from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("cognix", "0006_analysisresult_evaluation_feedback"),
    ]

    operations = [
        migrations.AddField(
            model_name="analysisresult",
            name="proctoring",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
