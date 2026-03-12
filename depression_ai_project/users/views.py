import os
import joblib
import numpy as np
import json
from google import genai  # Bibliothèque Google 2025
from django.shortcuts import render, redirect
from django.contrib.auth.models import User
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse, HttpResponse
from django.conf import settings
from django.db.models import Count, Avg
from .models import StudentAnalytics
from reportlab.pdfgen import canvas
from django.contrib.auth.models import User
from django.db.models import Max
 # Pour le PDF

# ==========================================
# 1. CONFIGURATION DES IA (IA CORE & SENTINEL)
# ==========================================

# --- Chargement du modèle de prédiction (XGBoost) ---
MODEL_PATH = os.path.join(settings.BASE_DIR, 'ml_models', 'depression_model.pkl')
SCALER_PATH = os.path.join(settings.BASE_DIR, 'ml_models', 'scaler.pkl')

model_xgb = None
scaler_xgb = None

try:
    if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH):
        model_xgb = joblib.load(MODEL_PATH)
        scaler_xgb = joblib.load(SCALER_PATH)
        print("--- [IA SUCCESS] : Neural Engine Core Online ---")
    else:
        print("--- [IA ERROR] : Neural files (.pkl) not found ---")
except Exception as e:
    print(f"--- [IA CRITICAL ERROR] : {e} ---")

# --- Configuration de l'Assistant IA Sentinel (Google GenAI 2025) ---
GEMINI_KEY = "AIzaSyDB2oKM-3_xGhUPpuY1k_7RoJWGxVhDXLw"
ai_client = genai.Client(api_key=GEMINI_KEY)


# ==========================================
# 2. DICTIONNAIRES DE MAPPING (TUNISIE & CODES)
# ==========================================

TUNISIA_ISO_MAP = {
    "Tunis": "TN-11", "Ariana": "TN-12", "Ben Arous": "TN-13", "Manouba": "TN-14",
    "Nabeul": "TN-21", "Zaghouan": "TN-22", "Bizerte": "TN-23", "Beja": "TN-31",
    "Jendouba": "TN-32", "Kef": "TN-33", "Siliana": "TN-34", "Kairouan": "TN-41",
    "Kasserine": "TN-42", "Sidi Bouzid": "TN-43", "Sousse": "TN-51", "Monastir": "TN-52",
    "Mahdia": "TN-53", "Sfax": "TN-61", "Gafsa": "TN-71", "Tozeur": "TN-72",
    "Kebili": "TN-73", "Gabes": "TN-81", "Medenine": "TN-82", "Tataouine": "TN-83"
}

TUNISIA_CITIES_IDS = {name: i for i, name in enumerate(sorted(TUNISIA_ISO_MAP.keys()))}
PROFESSION_MAPPING = {"Student": 0, "Teacher": 1, "Engineer": 2, "Doctor": 3, "Unemployed": 4, "Other": 5}
SLEEP_MAPPING = {"Less than 5 hours": 0, "5-6 hours": 1, "7-8 hours": 2, "More than 8 hours": 3}
DIET_MAPPING = {"Unhealthy": 0, "Moderate": 1, "Healthy": 2}
DEGREE_MAPPING = {"BSc": 0, "MSc": 1, "PhD": 2, "B.Tech": 3, "Diploma": 4, "Other": 5}


# ==========================================
# 3. VUES D'AUTHENTIFICATION
# ==========================================

def home(request):
    return render(request, "home.html")

def login_view(request):
    if request.method == "POST":
        u = request.POST.get("username")
        p = request.POST.get("password")
        user = authenticate(request, username=u, password=p)
        if user:
            login(request, user)
            return redirect("admin_dashboard") if user.is_superuser else redirect("user_dashboard")
        messages.error(request, "Nom d'utilisateur ou mot de passe incorrect")
    return render(request, "login.html")

def signup_view(request):
    if request.method == "POST":
        u, e, p, p2 = request.POST.get("username"), request.POST.get("email"), request.POST.get("password"), request.POST.get("password2")
        if p != p2: messages.error(request, "Les mots de passe ne correspondent pas")
        elif User.objects.filter(username=u).exists(): messages.error(request, "Pseudo déjà utilisé")
        else:
            User.objects.create_user(username=u, email=e, password=p)
            return redirect("login")
    return render(request, "signup.html")

def logout_view(request):
    logout(request); return redirect("home")


# ==========================================
# 4. DASHBOARDS & ANALYTICS (BI ENGINE)
# ==========================================

@login_required
def user_dashboard(request):
    # Récupérer l'historique pour le graphique de tendance (7 derniers jours)
    history = StudentAnalytics.objects.filter(city=request.user.username).order_by('-timestamp')[:7]
    h_data = [h.risk_score for h in reversed(history)]
    h_labels = [h.timestamp.strftime("%d/%m") for h in reversed(history)]

    context = {
        "user": request.user,
        "history_data": json.dumps(h_data),
        "history_labels": json.dumps(h_labels)
    }
    return render(request, "user-dashboard.html", context)

@login_required
def admin_dashboard(request):
    if not request.user.is_superuser: return redirect("home")
    return render(request, "admin-dashboard.html", {"users": User.objects.all()})

@login_required
def analytics_dashboard(request):
    total_records = StudentAnalytics.objects.count()
    depressed_count = StudentAnalytics.objects.filter(is_depressed=True).count()
    avg_risk = StudentAnalytics.objects.aggregate(Avg('risk_score'))['risk_score__avg'] or 0
    
    city_avg_raw = StudentAnalytics.objects.values('city').annotate(avg=Avg('risk_score'))
    map_data = {TUNISIA_ISO_MAP.get(item['city'], "Unknown"): round(item['avg'], 1) for item in city_avg_raw}
    
    city_stats = StudentAnalytics.objects.values('city').annotate(count=Count('id')).order_by('-count')[:8]
    sleep_stats = StudentAnalytics.objects.values('sleep_duration').annotate(risk=Avg('risk_score')).order_by('risk')

    context = {
        'total': total_records,
        'risk_percent': round((depressed_count/total_records)*100, 1) if total_records > 0 else 0,
        'avg_risk': round(avg_risk, 1),
        'map_data': map_data,
        'city_labels': [item['city'] for item in city_stats],
        'city_counts': [item['count'] for item in city_stats],
        'sleep_labels': [item['sleep_duration'] for item in sleep_stats],
        'sleep_risks': [round(item['risk'], 1) for item in sleep_stats],
        'pie_data': [depressed_count, total_records - depressed_count]
    }
    return render(request, "analytics.html", context)


# ==========================================
# 5. LOGIQUE IA (PREDICTION, SENTINEL & THERAPY)
# ==========================================

@login_required
def predict_depression(request):
    if request.method == "POST":
        if not model_xgb or not scaler_xgb: return JsonResponse({"error": "Neural Core Offline"}, status=500)
        try:
            def get_v(key, default, mapping=None):
                val = request.POST.get(key)
                if not val or val.strip() == "": return default
                return mapping.get(val, default) if mapping else float(val)

            raw_city = request.POST.get('city', 'Tunis')
            raw_sleep = request.POST.get('sleep_duration', '7-8 hours')
            
            feature_values = [
                int(get_v('gender', 1)), int(get_v('age', 22)),
                int(TUNISIA_CITIES_IDS.get(raw_city, 22)),
                int(get_v('profession', 0, PROFESSION_MAPPING)),
                int(get_v('academic_pressure', 3)), 0,
                float(get_v('cgpa', 12.0)), int(get_v('study_satisfaction', 3)),
                0, int(SLEEP_MAPPING.get(raw_sleep, 2)),
                int(get_v('dietary_habits', 1, DIET_MAPPING)),
                int(get_v('degree', 0, DEGREE_MAPPING)),
                int(get_v('suicidal_thoughts', 0)), int(get_v('work_study_hours', 6)),
                int(get_v('financial_stress', 2)), int(get_v('family_history', 0))
            ]

            input_array = np.array(feature_values).reshape(1, -1)
            scaled_features = scaler_xgb.transform(input_array)
            prediction = model_xgb.predict(scaled_features)[0]
            probability = round(float(model_xgb.predict_proba(scaled_features)[0][1]) * 100, 2)

            # Sauvegarde BDD pour l'utilisateur
            StudentAnalytics.objects.create(
                user=request.user, gender="Homme" if request.POST.get('gender') == "1" else "Femme",
                age=int(get_v('age', 22)), city=request.user.username,
                cgpa=float(get_v('cgpa', 12.0)), academic_pressure=int(get_v('academic_pressure', 3)),
                study_satisfaction=int(get_v('study_satisfaction', 3)), sleep_duration=raw_sleep,
                financial_stress=int(get_v('financial_stress', 2)), risk_score=probability,
                is_depressed=True if int(prediction) == 1 else False
            )

            return JsonResponse({'result': int(prediction), 'probability': probability})
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

@login_required
def ai_sentinel_chat(request):
    """Assistant IA supportant le Français, l'Anglais et la Derja Tunisienne."""
    if request.method == "POST":
        msg = request.POST.get('message')
        mode = request.POST.get('mode', 'general') # Détecter le mode (Général ou Thérapie)
        risk = request.POST.get('risk_score', '0')
        cgpa = request.POST.get('cgpa', 'N/A')
        sleep = request.POST.get('sleep', 'N/A')
        
        # Définition du contexte selon le mode
        if mode == 'therapy':
            system_context = f"Tu es 'MindCare Sentinel' en MODE THÉRAPIE ZEN. Ton ton est très doux, lent et apaisant. Tu es un expert en TCC. Patient : Risque {risk}%. Aide-le à se relaxer et à déconstruire ses pensées négatives."
        else:
            system_context = f"Tu es 'MindCare Sentinel', assistant IA expert. Patient : Risque {risk}%. Réponds de manière pro et courte."

        prompt = f"""
        {system_context}
        LANGUES : Tu dois comprendre et répondre en Français ou en DERJA TUNISIENNE (Arabe tunisien). 
        Utilise des expressions tunisiennes comme 'Lebes', 'Wassa3 belek' si besoin.
        SÉCURITÉ : Si risque > 70% ou mention de suicide, donne le SOS Tunisie (190).
        Patient : {msg}
        """
        
        try:
            response = ai_client.models.generate_content(model="gemini-flash-latest", contents=prompt)
            return JsonResponse({'reply': response.text})
        except Exception as e:
            return JsonResponse({'error': "Échec Sentinel Core"}, status=500)


# ==========================================
# 6. NOUVELLES FONCTIONNALITÉS (PDF, CABINET, THERAPY, PROFILE)
# ==========================================

@login_required
def export_pdf(request):
    """Génère un rapport clinique PDF professionnel."""
    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="MindCare_Report_{request.user.username}.pdf"'
    p = canvas.Canvas(response)
    p.setFont("Helvetica-Bold", 18)
    p.drawString(100, 800, "RAPPORT CLINIQUE - MINDCARE AI")
    p.setFont("Helvetica", 12)
    p.drawString(100, 770, f"Patient : {request.user.username.upper()}")
    
    last = StudentAnalytics.objects.filter(city=request.user.username).last()
    if last:
        p.drawString(100, 740, f"Score de Risque IA : {last.risk_score}%")
        p.drawString(100, 720, f"État : {'Alerte Dépressive' if last.is_depressed else 'Stable'}")
    
    p.showPage()
    p.save()
    return response

@login_required
def cabinet_3d(request):
    return render(request, "cabinet_3d.html")

@login_required
def therapy_hub(request):
    return render(request, "therapy_hub.html")

@login_required
def profile_view(request):
    if request.method == "POST":
        u = request.user
        u.first_name = request.POST.get('first_name')
        u.last_name = request.POST.get('last_name')
        u.email = request.POST.get('email')
        u.save()
        messages.success(request, "Profil mis à jour.")
        return redirect('profile_view')
    
    context = {
        "user": request.user,
        "session_id": hex(id(request.session)).upper()[-8:],
        "last_login": request.user.last_login.strftime("%d %b %Y | %H:%M") if request.user.last_login else "First Session"
    }
    return render(request, "profile.html", context)
# --- ADMIN COMMAND CENTER ---
@login_required
def admin_command_center(request):
    if not request.user.is_superuser:
        return redirect("user_dashboard")
    
    # 1. Fetch Users
    all_users = User.objects.all().order_by('-date_joined')
    
    # 2. Crisis Monitor: risk > 85%
    critical_records = StudentAnalytics.objects.filter(risk_score__gt=85.0).order_by('-timestamp')[:10]
    
    # 3. Aggregates
    total_users = User.objects.count()
    total_scans = StudentAnalytics.objects.count()
    active_critical = StudentAnalytics.objects.filter(risk_score__gt=85.0).count()

    context = {
        "all_users": all_users,
        "critical_records": critical_records,
        "total_users": total_users,
        "total_scans": total_scans,
        "active_critical": active_critical,
    }
    return render(request, "admin-dashboard.html", context)

# --- ADMIN ACTIONS ---
@login_required
def admin_delete_user(request, user_id):
    if request.user.is_superuser:
        user = User.objects.get(id=user_id)
        if user != request.user:
            user.delete()
            messages.success(request, "User successfully purged.")
    return redirect('admin_dashboard')

@login_required
def admin_change_role(request, user_id):
    if request.user.is_superuser:
        user = User.objects.get(id=user_id)
        if user != request.user:
            user.is_superuser = not user.is_superuser
            user.is_staff = user.is_superuser
            user.save()
            messages.success(request, "Access level updated.")
    return redirect('admin_dashboard')