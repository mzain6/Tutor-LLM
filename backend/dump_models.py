import os; from google import genai
client = genai.Client(api_key=os.environ['GOOGLE_API_KEY'])
with open('models.txt', 'w') as f:
    for m in client.models.list():
        if 'embed' in m.name.lower() or 'embedContent' in [getattr(m, 'supported_generation_methods', [])]:
            f.write(m.name + '\n')
