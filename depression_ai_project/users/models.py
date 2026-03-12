# users/models.py
from django.db import models
from django.contrib.auth.models import User # Ajoutez cet import

class StudentAnalytics(models.Model):
    # AJOUTEZ CETTE LIGNE :
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True) 
    
    gender = models.CharField(max_length=10)
    age = models.IntegerField()
    city = models.CharField(max_length=100)
    cgpa = models.FloatField()
    academic_pressure = models.IntegerField()
    study_satisfaction = models.IntegerField()
    sleep_duration = models.CharField(max_length=50)
    financial_stress = models.IntegerField()
    risk_score = models.FloatField()
    is_depressed = models.BooleanField()
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Student Analytics Data"