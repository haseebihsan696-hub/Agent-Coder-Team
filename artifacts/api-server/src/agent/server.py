import os
import uuid
import asyncio
import zipfile
import io
import threading
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .agents import compiled_graph, ProjectState

app = FastAPI(title="AI Coding Assistant Agent API", root_path="/api/agent-py")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job store
jobs: dict = {}


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=5)


class AgentStepOut(BaseModel):
    agent: str
    status: str
    message: str
    detail: Optional[str] = None


class GeneratedFileOut(BaseModel):
    path: str
    content: str
    language: Optional[str] = None


class JobStatusOut(BaseModel):
    jobId: str
    status: str
    prompt: str
    steps: list[AgentStepOut]
    files: list[GeneratedFileOut]
    error: Optional[str] = None
    projectName: Optional[str] = None
    projectDescription: Optional[str] = None


def run_pipeline(job_id: str, prompt: str):
    """Run the LangGraph pipeline in a background thread."""
    job = jobs[job_id]
    
    try:
        initial_state: ProjectState = {
            "prompt": prompt,
            "project_name": "",
            "project_description": "",
            "plan": "",
            "file_tasks": [],
            "files": [],
            "steps": [
                {"agent": "planner", "status": "running", "message": "Analyzing your request...", "detail": None},
                {"agent": "architect", "status": "pending", "message": "Waiting...", "detail": None},
                {"agent": "coder", "status": "pending", "message": "Waiting...", "detail": None},
            ],
            "error": None,
        }
        
        job["steps"] = initial_state["steps"]
        job["status"] = "running"
        
        # Run the graph, capturing intermediate states
        for event in compiled_graph.stream(initial_state, stream_mode="updates"):
            for node_name, node_state in event.items():
                if node_name == "planner":
                    # Mark architect as running
                    steps = list(node_state.get("steps", job["steps"]))
                    for i, s in enumerate(steps):
                        if s["agent"] == "architect":
                            steps[i] = {**s, "status": "running", "message": "Breaking down into files..."}
                    job["steps"] = steps
                    job["project_name"] = node_state.get("project_name", "")
                    job["project_description"] = node_state.get("project_description", "")
                    job["plan"] = node_state.get("plan", "")
                    
                elif node_name == "architect":
                    steps = list(node_state.get("steps", job["steps"]))
                    for i, s in enumerate(steps):
                        if s["agent"] == "coder":
                            steps[i] = {**s, "status": "running", "message": "Writing code..."}
                    job["steps"] = steps
                    job["file_tasks"] = node_state.get("file_tasks", [])
                    
                elif node_name == "coder":
                    job["steps"] = node_state.get("steps", job["steps"])
                    job["files"] = node_state.get("files", [])
        
        job["status"] = "done"
        
    except Exception as e:
        job["status"] = "error"
        job["error"] = str(e)
        # Mark all running steps as error
        for step in job["steps"]:
            if step["status"] == "running":
                step["status"] = "error"
                step["message"] = f"Error: {str(e)[:100]}"


@app.post("/generate")
async def generate_project(body: GenerateRequest):
    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        "jobId": job_id,
        "status": "pending",
        "prompt": body.prompt,
        "steps": [
            {"agent": "planner", "status": "pending", "message": "Waiting to start...", "detail": None},
            {"agent": "architect", "status": "pending", "message": "Waiting...", "detail": None},
            {"agent": "coder", "status": "pending", "message": "Waiting...", "detail": None},
        ],
        "files": [],
        "file_tasks": [],
        "error": None,
        "project_name": "",
        "project_description": "",
        "plan": "",
    }
    
    # Run pipeline in background thread (LangGraph is sync)
    thread = threading.Thread(target=run_pipeline, args=(job_id, body.prompt), daemon=True)
    thread.start()
    
    return {"jobId": job_id, "status": "pending"}


@app.get("/jobs/{job_id}")
async def get_job_status(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return {
        "jobId": job["jobId"],
        "status": job["status"],
        "prompt": job["prompt"],
        "steps": job["steps"],
        "files": job["files"],
        "error": job.get("error"),
        "projectName": job.get("project_name") or None,
        "projectDescription": job.get("project_description") or None,
    }


@app.get("/jobs/{job_id}/download")
async def download_project(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "done":
        raise HTTPException(status_code=400, detail="Project generation not complete")
    
    project_name = job.get("project_name") or "generated-project"
    files = job.get("files", [])
    
    # Create zip in memory
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in files:
            zf.writestr(f"{project_name}/{f['path']}", f["content"])
    
    zip_buffer.seek(0)
    
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{project_name}.zip"'}
    )


@app.get("/examples")
async def get_examples():
    return {
        "examples": [
            {
                "title": "Calculator Web App",
                "prompt": "Build a calculator web app with add, subtract, multiply and divide buttons.",
                "category": "Web App"
            },
            {
                "title": "Todo List App",
                "prompt": "Build a todo list web app where users can add, complete, and delete tasks. Store tasks in localStorage.",
                "category": "Web App"
            },
            {
                "title": "Weather Dashboard",
                "prompt": "Build a weather dashboard web app that shows current weather and a 5-day forecast using the Open-Meteo free API.",
                "category": "Web App"
            },
            {
                "title": "REST API with FastAPI",
                "prompt": "Build a REST API for a bookstore using Python FastAPI. Include endpoints for listing, creating, updating, and deleting books.",
                "category": "API"
            },
            {
                "title": "Python CLI Tool",
                "prompt": "Build a Python command-line tool that converts CSV files to JSON and JSON files to CSV.",
                "category": "CLI"
            },
            {
                "title": "Markdown Blog",
                "prompt": "Build a simple static blog using HTML, CSS, and JavaScript that reads markdown files and renders them as blog posts.",
                "category": "Web App"
            },
        ]
    }


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}
