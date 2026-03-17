from rag_pipeline import get_embeddings
try:
    emb = get_embeddings()
    emb.embed_query('hello')
    print('Embedding query succeeded')
except Exception as e:
    import traceback
    traceback.print_exc()
