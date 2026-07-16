import os, json, re
def scan():
    es_path = 'c:/IA/ai-development-proyects/proyecto/src/frontend/messages/es.json'
    with open(es_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    namespaces = set(data.keys())
    
    src_dir = 'c:/IA/ai-development-proyects/proyecto/src/frontend'
    found_ns = set()
    for root, dirs, files in os.walk(src_dir):
        if 'node_modules' in root or '.next' in root: continue
        for file in files:
            if file.endswith(('.tsx', '.ts')):
                with open(os.path.join(root, file), 'r', encoding='utf-8') as f:
                    content = f.read()
                    matches = re.findall(r'useTranslations\([\'"](.*?)[\'"]\)', content)
                    for m in matches:
                        base_ns = m.split('.')[0]
                        found_ns.add(base_ns)

    missing = found_ns - namespaces
    print('Missing root namespaces:', sorted(list(missing)))
scan()
