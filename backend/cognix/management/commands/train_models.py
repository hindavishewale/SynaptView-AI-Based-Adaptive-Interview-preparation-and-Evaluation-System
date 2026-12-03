from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Train and save Cognix ML models to backend/models/"

    def handle(self, *args, **kwargs):
        self.stdout.write("Starting Cognix ML model training...")
        try:
            from cognix.ai_pipeline.train_models import conf_model, perf_model, weak_model
            self.stdout.write(self.style.SUCCESS("✅ All models trained and saved to backend/models/"))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"❌ Training failed: {e}"))
