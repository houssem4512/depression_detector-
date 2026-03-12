import os
import pandas as pd
import django

# 1. Configurer l'environnement Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'depression_ai_project.settings')
django.setup() # Cette ligne ne doit être que ICI, pas dans models.py

from users.models import StudentAnalytics

def import_clinical_data(csv_file_path):
    print(f"--- Importation depuis {csv_file_path} ---")
    
    if not os.path.exists(csv_file_path):
        print(f"Erreur : Le fichier {csv_file_path} est introuvable.")
        return

    df = pd.read_csv(csv_file_path)
    
    # Nettoyage rapide pour éviter les erreurs de type
    df['CGPA'] = pd.to_numeric(df['CGPA'], errors='coerce').fillna(12.0)
    df['Financial Stress'] = pd.to_numeric(df['Financial Stress'], errors='coerce').fillna(2)
    df['Depression'] = pd.to_numeric(df['Depression'], errors='coerce').fillna(0)

    # Nettoyage BDD
    StudentAnalytics.objects.all().delete()

    records = []
    for _, row in df.iterrows():
        is_dep = True if row['Depression'] == 1 else False
        records.append(StudentAnalytics(
            gender=str(row['Gender']),
            age=int(row['Age']),
            city=str(row['City']),
            cgpa=float(row['CGPA']),
            academic_pressure=int(row['Academic Pressure']),
            study_satisfaction=int(row['Study Satisfaction']),
            sleep_duration=str(row['Sleep Duration']),
            financial_stress=int(row['Financial Stress']),
            risk_score=85.0 if is_dep else 15.0,
            is_depressed=is_dep
        ))
        
        if len(records) >= 500:
            StudentAnalytics.objects.bulk_create(records)
            records = []

    if records:
        StudentAnalytics.objects.bulk_create(records)

    print(f"--- SUCCÈS : {StudentAnalytics.objects.count()} lignes importées ! ---")

if __name__ == "__main__":
    import_clinical_data('dep.csv')