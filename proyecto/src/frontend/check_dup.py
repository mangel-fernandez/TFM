import json

def detect_duplicates(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            print(f"DUPLICATE KEY DETECTED: {k}")
        d[k] = v
    return d

files = [
    r"c:\IA\ai-development-proyects\proyecto\src\frontend\messages\en.json",
    r"c:\IA\ai-development-proyects\proyecto\src\frontend\messages\es.json"
]

for file in files:
    print(f"Checking {file}...")
    try:
        with open(file, 'r', encoding='utf-8') as f:
            json.load(f, object_pairs_hook=detect_duplicates)
    except Exception as e:
        print(f"Error reading {file}: {e}")

print("Check completed.")
