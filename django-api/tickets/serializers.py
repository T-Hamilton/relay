from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Comment, Tag, Ticket


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "color"]


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name"]


class CommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Comment
        fields = ["id", "ticket", "author_name", "body", "created_at"]
        read_only_fields = ["created_at"]


class TicketSerializer(serializers.ModelSerializer):
    # Read: nested objects. Write: *_id fields. This keeps the REST contract
    # clean for the RTK Query layer on the frontend.
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        queryset=Tag.objects.all(), many=True, write_only=True, required=False, source="tags"
    )
    assignee = UserSerializer(read_only=True)
    assignee_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
        source="assignee",
    )
    comments = CommentSerializer(many=True, read_only=True)
    comment_count = serializers.IntegerField(source="comments.count", read_only=True)

    class Meta:
        model = Ticket
        fields = [
            "id",
            "title",
            "description",
            "status",
            "priority",
            "requester_name",
            "assignee",
            "assignee_id",
            "tags",
            "tag_ids",
            "sla_due_at",
            "created_at",
            "updated_at",
            "comments",
            "comment_count",
        ]
        read_only_fields = ["created_at", "updated_at"]
