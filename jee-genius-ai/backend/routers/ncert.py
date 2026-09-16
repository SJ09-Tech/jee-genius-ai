import os
import re
import urllib.parse
from fastapi import APIRouter, Depends
from security import get_current_user

router = APIRouter(prefix="/api/ncert", tags=["ncert"])
NCERT_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'ncert')

def map_filename_to_title(filename: str) -> str:
    """Translates raw NCERT filename (e.g. lech101.pdf) into a clean, intuitive title."""
    match = re.match(r'^([a-z])([a-z])([a-z]+)(\d)(\w+)\.pdf$', filename)
    if not match:
        return filename.replace('.pdf', '')
        
    cls_char, lang_char, sub_code, part, chap = match.groups()
    cls_name = "Class 12" if cls_char == 'l' else "Class 11" if cls_char == 'k' else ""
    
    sub_name = ""
    if sub_code == 'ch': sub_name = "Chemistry"
    elif sub_code == 'mh': sub_name = "Mathematics"
    elif sub_code == 'ph': sub_name = "Physics"
    elif sub_code == 'gy': sub_name = "Geography"
    elif sub_code == 'bo': sub_name = "Biology"
    
    if chap.isdigit():
        chap_name = f"Chapter {int(chap)}"
    else:
        if chap == "ps":
            chap_name = "Prelims & Syllabus"
        elif chap == "an":
            chap_name = "Answers & Hints"
        else:
            chap_name = f"Appendix ({chap.upper()})"
            
    parts = []
    if cls_name: parts.append(cls_name)
    if sub_name: parts.append(sub_name)
    parts.append(f"Part {part}")
    parts.append(f"— {chap_name}")
    
    return " ".join(parts)


@router.get("/books")
def get_ncert_books(current_user: dict = Depends(get_current_user)):
    classes = ['11th ncert', '12th ncert']
    grouped = {
        'Class 11': {},
        'Class 12': {}
    }

    if not os.path.exists(NCERT_DATA_DIR):
        os.makedirs(NCERT_DATA_DIR, exist_ok=True)
        return grouped

    for cls in classes:
        class_key = 'Class 11' if cls == '11th ncert' else 'Class 12'
        extracted_path = os.path.join(NCERT_DATA_DIR, cls, 'extracted')
        
        if os.path.exists(extracted_path):
            subjects = os.listdir(extracted_path)
            for subject in subjects:
                # Sanitize directory lookup
                if ".." in subject or "/" in subject or "\\" in subject:
                    continue
                    
                nice_subject = subject.upper()
                if nice_subject not in grouped[class_key]:
                    grouped[class_key][nice_subject] = []
                
                subject_path = os.path.join(extracted_path, subject)
                if os.path.isdir(subject_path):
                    files = [f for f in os.listdir(subject_path) if f.endswith('.pdf')]
                    for f in files:
                        beautiful_title = map_filename_to_title(f)
                        grouped[class_key][nice_subject].append({
                            "title": beautiful_title,
                            "filename": f,
                            "chunks": "PDF",
                            "isPremium": False,
                            "pdfUrl": f"http://localhost:8000/ncert-pdfs/{urllib.parse.quote(cls)}/extracted/{urllib.parse.quote(subject)}/{urllib.parse.quote(f)}"
                        })
                        
                    # Sort nicely by chapter title
                    grouped[class_key][nice_subject].sort(key=lambda x: x["title"])

    return grouped

