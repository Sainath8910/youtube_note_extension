> **Try the live Non-AI application:** [https://youtube-note-veif.onrender.com/](https://youtube-note-veif.onrender.com/)

# YouTube Knowledge

YouTube Knowledge is a browser-based learning workspace that connects YouTube videos, web pages, personal notes, and AI-powered learning tools. It is designed to help you capture what you learn and then use that material as a personal knowledge base.

## Why this application?

Learning material is spread across videos, articles, and notes. Important ideas are easy to forget, and finding connections between a new lesson and something you studied earlier can take time. Generic AI answers can also be difficult to trust when they do not show which saved material supports them.

## The solution

The Chrome extension gives you a learning sidebar on YouTube and supported web pages. It helps you save notes and collect transcripts and page content. The backend indexes supported material so you can ask questions about a video, your own knowledge, or both. AI answers are grounded in retrieved sources and include source information, while the Previous Context feature surfaces relevant notes and concepts from your earlier learning.

## Features

### AI learning tools

- **Transcript-based video analysis:** Generate a saved analysis with a summary, structured notes, topics, concepts, prerequisites, upcoming topics, timestamped key points and claims, and suggested questions.
- **AI analysis of web pages:** Analyze captured readable page text, review the result, and add the analysis to a note.
- **Retrieval-Augmented Generation (RAG):** Ask questions using semantically retrieved passages from your personal knowledge base rather than relying only on general model knowledge.
- **Choose the knowledge scope:** Ask about the current video, your personal knowledge base, or combined knowledge.
- **Grounded answers with sources:** Answers include the retrieved material used to support them. If the knowledge base does not contain enough information, the system is designed to say so.
- **Saved AI conversations:** Create conversations, ask follow-up questions, revisit previous messages and sources, and rename or delete conversations.
- **Previous Context Manager:** Surface notes from the current video, semantically related notes from your own library, and relevant concepts such as prerequisites and upcoming topics. Previous Context jobs can run asynchronously through Kafka.
- **AI-to-Non-AI workspace sync:** The sync bridge can transfer selected notes, folders, and playlists between this project and the Non-AI project.

### Notes and learning workspace

- **YouTube notes:** Save notes associated with a video, including timestamped notes.
- **Web-page notes and sources:** Save notes against page URLs and browse them by website and URL path.
- **Rich note documents:** Keep structured content such as headings, lists, checklists, tables, code, images, links, screenshots, and page positions.
- **Video and transcript library:** Browse saved videos, view transcript availability, read and copy available transcripts, and translate transcripts locally in supported recent Chrome or Edge browsers.
- **Folders and playlists:** Organize notes into folders and group videos into playlists.
- **Trash and recovery:** Restore deleted notes, folders, and playlists within the 30-day retention period or permanently delete them.
- **Account management:** Sign in with email or Google through Supabase, manage your profile, and reset or change your password.

## Technologies used

- **Browser extension and UI:** React, TypeScript, Vite, Chrome Extension Manifest V3
- **API and backend:** Python, Django, Django REST Framework
- **Database and vector search:** PostgreSQL, pgvector
- **Embeddings:** Qwen3-Embedding-0.6B via PyTorch and Hugging Face Transformers; embeddings are generated locally by the backend
- **AI generation:** Google Gemini for RAG answers and the primary video-analysis provider; Hugging Face Inference API can be configured as a video-analysis fallback
- **Authentication:** Supabase Auth and JWT
- **Video and transcript data:** `yt-dlp` and `youtube-transcript-api`
- **Background jobs:** Apache Kafka with `confluent-kafka`
- **Local services:** Docker Compose

## Run locally

### Prerequisites

- Python 3.12 or newer
- Node.js compatible with Vite 8 (Node.js 20.19+ or 22.12+)
- Docker Desktop with Docker Compose
- Google Chrome
- A Supabase project configured for Auth
- A Gemini API key for RAG answers and the default video-analysis provider

The first knowledge indexing or retrieval operation may download the Qwen embedding model from Hugging Face. Model loading and inference can take time and use significant memory; CUDA is used when available, otherwise the model runs on CPU.

### 1. Start PostgreSQL and Kafka

From the project root:

```powershell
docker compose up -d db kafka
```

The included Compose configuration starts PostgreSQL with pgvector on port `5432` and Kafka on port `9092`.

### 2. Configure and install the backend

From the project root:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env`:

- Set `SECRET_KEY` to a newly generated Django secret key.
- Set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` to match your local PostgreSQL service. The included Docker Compose defaults are `youtube_knowledge`, `youtube_user`, `youtube_password`, `localhost`, and `5432`.
- Set `SUPABASE_URL` to your Supabase project URL.
- Set `GEMINI_API_KEY` for RAG answer generation and the primary video-analysis provider.
- Optionally set `HF_TOKEN` to enable the Hugging Face video-analysis fallback.

Keep secrets private. Do not commit `.env` or put server-side API keys in frontend `VITE_` variables.

Apply database migrations:

```powershell
python manage.py migrate
```

### 3. Configure and build the Chrome extension

In another terminal, from the project root:

```powershell
cd extension
npm ci
Copy-Item .env.example .env.local
```

Edit `extension/.env.local`:

- Set `VITE_DJANGO_API_ORIGIN=http://localhost:8000`.
- Set `VITE_SUPABASE_URL` to the same Supabase project URL.
- Set `VITE_SUPABASE_PUBLISHABLE_KEY` to the project's public publishable (or anon) key. Never use a service-role key in the extension.

Build the extension:

```powershell
npm run build
```

In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `extension/dist`.

### 4. Run the backend and Previous Context worker

In the backend terminal, with the virtual environment active and the working directory set to `backend`:

```powershell
python manage.py runserver
```

In a second backend terminal, activate the same virtual environment and run the worker for asynchronous Previous Context jobs:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python manage.py run_previous_context_worker
```

Open YouTube in Chrome and use the extension sidebar. Sign in through the Supabase project configured above. The Django API is available at [http://127.0.0.1:8000/](http://127.0.0.1:8000/).

## Related project

The Non-AI version this project is available at [youtube_note](https://github.com/Sainath8910/youtube_note), with a live deployment at [https://youtube-note-veif.onrender.com/](https://youtube-note-veif.onrender.com/).
