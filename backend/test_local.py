from rag_pipeline import process_document, answer_question
session_id = process_document("../sample_syllabus.txt", "sample_syllabus.txt")
print(f"Session ID: {session_id}")
ans = answer_question(session_id, "What is the late policy?")
print(f"Answer: {ans}")
