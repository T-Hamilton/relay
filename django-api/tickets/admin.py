from django.contrib import admin

from .models import Comment, Tag, Ticket


class CommentInline(admin.TabularInline):
    model = Comment
    extra = 0


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "title",
        "status",
        "priority",
        "requester_name",
        "assignee",
        "sla_due_at",
        "created_at",
    ]
    list_filter = ["status", "priority", "tags"]
    search_fields = ["title", "description", "requester_name"]
    filter_horizontal = ["tags"]
    inlines = [CommentInline]


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ["name", "color"]
