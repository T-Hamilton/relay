from django.contrib.auth.models import User
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .models import Comment, Tag, Ticket
from .serializers import (
    CommentSerializer,
    TagSerializer,
    TicketSerializer,
    UserSerializer,
)

OPEN_STATUSES = ["open", "in_progress", "waiting"]


class TicketViewSet(viewsets.ModelViewSet):
    queryset = (
        Ticket.objects.all()
        .select_related("assignee")
        .prefetch_related("tags", "comments")
    )
    serializer_class = TicketSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]  # public reads, auth'd writes
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["status", "priority"]
    search_fields = ["title", "description", "requester_name"]
    ordering_fields = ["created_at", "sla_due_at", "priority"]

    @action(detail=True, methods=["post"])
    def comment(self, request, pk=None):
        """POST /api/tickets/{id}/comment/ — add a comment to a ticket."""
        ticket = self.get_object()
        serializer = CommentSerializer(
            data={"ticket": ticket.id, "body": request.data.get("body", "")}
        )
        serializer.is_valid(raise_exception=True)
        author = request.user if request.user.is_authenticated else None
        serializer.save(
            author=author,
            author_name=request.data.get("author_name")
            or (author.username if author else "Anonymous"),
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class TagViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [AllowAny]


@api_view(["GET"])
def me(request):
    if not request.user.is_authenticated:
        return Response({"detail": "unauthenticated"}, status=401)
    return Response(UserSerializer(request.user).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def metrics_summary(request):
    """Aggregate snapshot consumed by the FastAPI live-metrics stream.

    AllowAny + non-sensitive aggregates only, so the async edge service can
    poll it without holding a user token.
    """
    qs = Ticket.objects.all()
    now = timezone.now()
    open_qs = qs.filter(status__in=OPEN_STATUSES)
    return Response(
        {
            "total": qs.count(),
            "open": open_qs.count(),
            "by_status": {
                s: qs.filter(status=s).count()
                for s in ["open", "in_progress", "waiting", "resolved"]
            },
            "by_priority": {
                p: open_qs.filter(priority=p).count()
                for p in ["low", "medium", "high", "urgent"]
            },
            "sla_breached": open_qs.filter(sla_due_at__lt=now).count(),
            "resolved_today": qs.filter(
                status="resolved", updated_at__date=now.date()
            ).count(),
            "generated_at": now.isoformat(),
        }
    )
