from google import genai

KEY = "AIzaSyDB2oKM-3_xGhUPpuY1k_7RoJWGxVhDXLw"
client = genai.Client(api_key=KEY)

try:
    print("Tentative avec Gemini Flash Latest...")
    response = client.models.generate_content(
        model="gemini-flash-latest", 
        contents="Dis uniquement le mot 'SYNCHRONISE'."
    )
    print(f"RÉPONSE IA : {response.text}")
except Exception as e:
    print(f"ERREUR : {e}")