from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("cognix", "0004_analysisresult_face_emotion_available_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="analysisresult",
            name="semantic_score",
            field=models.FloatField(default=0.0),
        ),
        migrations.AddField(
            model_name="analysisresult",
            name="semantic_label",
            field=models.CharField(blank=True, max_length=50),
        ),
        migrations.AddField(
            model_name="analysisresult",
            name="recovery",
            field=models.JSONField(default=dict),
        ),
    ]