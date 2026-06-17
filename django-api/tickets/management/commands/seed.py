"""Seed realistic demo data. Idempotent: wipes tickets/tags and reseeds."""
import random
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from tickets.models import Comment, Tag, Ticket

TAGS = [
    ("billing", "#f0a35e"),
    ("bug", "#ef5b6f"),
    ("api", "#5b8def"),
    ("auth", "#a974f0"),
    ("performance", "#43c59e"),
    ("onboarding", "#6cc24a"),
]

TICKETS = [
    ("Login returns 500 after password reset", "auth", "urgent", "open"),
    ("Invoice PDF totals don't match dashboard", "billing", "high", "in_progress"),
    ("Webhook deliveries delayed ~10 minutes", "api", "high", "open"),
    ("CSV export times out on large accounts", "performance", "medium", "waiting"),
    ("SSO redirect loop on Safari", "auth", "high", "open"),
    ("Rate limit headers missing on v2 endpoints", "api", "low", "open"),
    ("Onboarding checklist won't mark complete", "onboarding", "medium", "in_progress"),
    ("Duplicate charge on annual upgrade", "billing", "urgent", "open"),
    ("Search returns stale results for ~30s", "performance", "medium", "waiting"),
    ("Mobile app crashes opening attachments", "bug", "high", "open"),
    ("API key rotation revokes the wrong key", "api", "urgent", "in_progress"),
    ("Dark mode unreadable on report cards", "bug", "low", "resolved"),
    ("Seat count off by one after invite", "billing", "medium", "resolved"),
    ("Password reset email lands in spam", "auth", "low", "waiting"),
    ("Dashboard charts blank on first load", "bug", "medium", "open"),
    ("Bulk import skips rows silently", "onboarding", "high", "in_progress"),
]

REQUESTERS = [
    "Dana Whitfield", "Marcus Lee", "Priya Nair", "Tom Alvarez", "Sasha Kim",
    "Ben Okafor", "Lena Frost", "Owen Park", "Mira Castellano", "Jules Reyes",
]

COMMENTS = [
    "Thanks for the report — reproduced on staging, digging in now.",
    "Can you share the account ID and a rough timestamp?",
    "Looks related to the deploy this morning, checking the rollback.",
    "Escalating to the platform team, this is hitting multiple customers.",
    "Workaround posted in the thread; permanent fix tracked in the next sprint.",
]


class Command(BaseCommand):
    help = "Seed Relay with realistic demo tickets."

    def handle(self, *args, **options):
        # Users -----------------------------------------------------------
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@relay.dev", "admin12345")
            self.stdout.write("created superuser admin / admin12345")
        agent, _ = User.objects.get_or_create(
            username="agent", defaults={"first_name": "Demo", "last_name": "Agent"}
        )
        agent.set_password("relay12345")
        agent.save()
        agents = [agent]
        for uname in ("rblake", "nmccoy"):
            u, _ = User.objects.get_or_create(username=uname)
            agents.append(u)

        # Reset domain data ----------------------------------------------
        Comment.objects.all().delete()
        Ticket.objects.all().delete()
        Tag.objects.all().delete()

        tags = {name: Tag.objects.create(name=name, color=color) for name, color in TAGS}

        now = timezone.now()
        sla_windows = {"urgent": 4, "high": 8, "medium": 24, "urgent2": 4}
        for i, (title, tag, priority, status) in enumerate(TICKETS):
            created = now - timedelta(hours=random.randint(1, 96))
            hours = {"urgent": 4, "high": 8, "medium": 24, "low": 72}[priority]
            sla = created + timedelta(hours=hours)
            ticket = Ticket.objects.create(
                title=title,
                description=f"Reported by a customer. {title}. Steps to reproduce attached.",
                status=status,
                priority=priority,
                requester_name=random.choice(REQUESTERS),
                assignee=random.choice(agents) if status != "open" else None,
                sla_due_at=sla,
                created_at=created,
            )
            ticket.tags.add(tags[tag])
            for _ in range(random.randint(0, 3)):
                Comment.objects.create(
                    ticket=ticket,
                    author=random.choice(agents),
                    author_name=random.choice(agents).username,
                    body=random.choice(COMMENTS),
                    created_at=created + timedelta(minutes=random.randint(5, 240)),
                )

        self.stdout.write(self.style.SUCCESS(f"Seeded {Ticket.objects.count()} tickets."))
        self.stdout.write("Login for the web app:  agent / relay12345")
        self.stdout.write("Django admin:           admin / admin12345")
