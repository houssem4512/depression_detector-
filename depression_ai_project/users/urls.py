from django.urls import path
from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("login/", views.login_view, name="login"),
    path("signup/", views.signup_view, name="signup"),
    path("dashboard/", views.user_dashboard, name="user_dashboard"),
    path("admin-dashboard/", views.admin_dashboard, name="admin_dashboard"),
    path("logout/", views.logout_view, name="logout"),
    
    # This MUST match the fetch URL in script.js
    path("predict/", views.predict_depression, name="predict_depression"),
     path("analytics/", views.analytics_dashboard, name="analytics_dashboard"),
     # users/urls.py
    path("ai-sentinel-chat/", views.ai_sentinel_chat, name="ai_sentinel_chat"),
    path("cabinet-3d/", views.cabinet_3d, name="cabinet_3d"),
    path("export-pdf/", views.export_pdf, name="export_pdf"),
    path("profile/", views.profile_view, name="profile_view"),
    path("therapy/", views.therapy_hub, name="therapy_hub"),
path("admin-control/", views.admin_command_center, name="admin_dashboard"),
path("delete-user/<int:user_id>/", views.admin_delete_user, name="admin_delete_user"),
path("change-role/<int:user_id>/", views.admin_change_role, name="admin_change_role"),

]