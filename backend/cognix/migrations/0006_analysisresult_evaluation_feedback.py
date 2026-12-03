from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("cognix", "0005_analysisresult_semantic_recovery_fields"),
    ]

    operations = [
        migrations.AddField(
            model_name="analysisresult",
            name="evaluation_feedback",
            field=models.TextField(blank=True),
        ),
    ]