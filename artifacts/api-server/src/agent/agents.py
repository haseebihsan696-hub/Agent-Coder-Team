import os
import json
import re
from typing import TypedDict, Annotated, List, Optional
from langgraph.graph import StateGraph, END
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage

def get_llm():
    """Create LLM at call time so it always picks up the current GROQ_API_KEY."""
    api_key = os.environ.get("GROQ_API_KEY", "")
    if not api_key:
        raise ValueError("GROQ_API_KEY environment variable is not set")
    return ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=api_key,
        temperature=0.3,
        max_tokens=4096,
    )

class AgentStep(TypedDict):
    agent: str
    status: str  # pending | running | done | error
    message: str
    detail: Optional[str]

class GeneratedFile(TypedDict):
    path: str
    content: str
    language: Optional[str]

class ProjectState(TypedDict):
    prompt: str
    project_name: str
    project_description: str
    plan: str
    file_tasks: List[dict]
    files: List[GeneratedFile]
    steps: List[AgentStep]
    error: Optional[str]


def get_language_from_path(path: str) -> str:
    ext_map = {
        ".py": "python",
        ".js": "javascript",
        ".ts": "typescript",
        ".tsx": "typescriptreact",
        ".jsx": "javascriptreact",
        ".html": "html",
        ".css": "css",
        ".json": "json",
        ".md": "markdown",
        ".sh": "bash",
        ".yml": "yaml",
        ".yaml": "yaml",
        ".toml": "toml",
        ".sql": "sql",
        ".rs": "rust",
        ".go": "go",
        ".java": "java",
        ".cpp": "cpp",
        ".c": "c",
        ".rb": "ruby",
        ".php": "php",
        ".swift": "swift",
        ".kt": "kotlin",
    }
    for ext, lang in ext_map.items():
        if path.endswith(ext):
            return lang
    return "text"


def extract_json_from_response(text: str) -> str:
    """Extract JSON from a response that may contain thinking/reasoning tags."""
    # Remove <think>...</think> blocks
    text = re.sub(r'<think>.*?</think>', '', text, flags=re.DOTALL)
    text = text.strip()
    
    # Try to find JSON block in markdown code fences
    json_match = re.search(r'```(?:json)?\s*(\{[\s\S]*?\})\s*```', text)
    if json_match:
        return json_match.group(1)
    
    # Try to find raw JSON object
    json_match = re.search(r'(\{[\s\S]*\})', text)
    if json_match:
        return json_match.group(1)
    
    return text


def planner_node(state: ProjectState) -> ProjectState:
    """Planner agent: analyzes the user request and creates a high-level project plan."""
    prompt = state["prompt"]
    llm = get_llm()

    system_prompt = """You are a senior software architect. Your job is to analyze a user's project request and create a concise, actionable project plan.

Output a JSON object with exactly these fields:
{
  "project_name": "short-kebab-case-name",
  "project_description": "One sentence describing what this project does",
  "plan": "2-3 paragraph high level plan describing the architecture and approach",
  "tech_stack": ["list", "of", "technologies"],
  "project_type": "web_app | api | cli | library | script"
}

Be specific and practical. Focus on what will actually be built."""

    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=f"Create a project plan for: {prompt}")
    ]
    
    response = llm.invoke(messages)
    content = response.content
    
    try:
        json_str = extract_json_from_response(content)
        data = json.loads(json_str)
        project_name = data.get("project_name", "my-project")
        project_description = data.get("project_description", "A generated project")
        plan = data.get("plan", content)
    except Exception:
        project_name = "my-project"
        project_description = prompt[:100]
        plan = content

    new_steps = list(state["steps"])
    for i, step in enumerate(new_steps):
        if step["agent"] == "planner":
            new_steps[i] = {
                "agent": "planner",
                "status": "done",
                "message": "Project plan created",
                "detail": project_description,
            }
            break

    return {
        **state,
        "project_name": project_name,
        "project_description": project_description,
        "plan": plan,
        "steps": new_steps,
    }


def architect_node(state: ProjectState) -> ProjectState:
    """Architect agent: breaks the plan into specific file tasks."""
    prompt = state["prompt"]
    plan = state["plan"]
    project_name = state["project_name"]
    llm = get_llm()

    system_prompt = """You are a software architect. Given a project plan, define the exact files that need to be created.

Output a JSON object with exactly this structure:
{
  "files": [
    {
      "path": "relative/file/path.ext",
      "description": "What this file does and what it should contain",
      "type": "main | config | component | util | style | test | docs"
    }
  ]
}

Rules:
- Include ALL files needed for a complete, runnable project
- Always include a README.md
- For web apps: include index.html, CSS, and JS files
- For APIs: include main server file, routes, and package.json/requirements.txt
- For Python projects: include requirements.txt
- For Node projects: include package.json
- Keep to 4-8 files for simplicity unless the project truly needs more
- Paths should be relative, no leading slash"""

    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=f"Project: {project_name}\nUser request: {prompt}\n\nPlan:\n{plan}")
    ]

    response = llm.invoke(messages)
    content = response.content

    try:
        json_str = extract_json_from_response(content)
        data = json.loads(json_str)
        file_tasks = data.get("files", [])
        if not file_tasks:
            raise ValueError("No files in response")
    except Exception:
        # Fallback: create a basic web app structure
        file_tasks = [
            {"path": "index.html", "description": "Main HTML file", "type": "main"},
            {"path": "style.css", "description": "Styles", "type": "style"},
            {"path": "script.js", "description": "JavaScript logic", "type": "main"},
            {"path": "README.md", "description": "Project documentation", "type": "docs"},
        ]

    new_steps = list(state["steps"])
    for i, step in enumerate(new_steps):
        if step["agent"] == "architect":
            new_steps[i] = {
                "agent": "architect",
                "status": "done",
                "message": f"Architecture defined: {len(file_tasks)} files planned",
                "detail": ", ".join(f["path"] for f in file_tasks[:5]) + ("..." if len(file_tasks) > 5 else ""),
            }
            break

    return {
        **state,
        "file_tasks": file_tasks,
        "steps": new_steps,
    }


def coder_node(state: ProjectState) -> ProjectState:
    """Coder agent: generates actual code for each file."""
    prompt = state["prompt"]
    plan = state["plan"]
    project_name = state["project_name"]
    file_tasks = state["file_tasks"]
    llm = get_llm()

    system_prompt = """You are an expert software developer. Generate complete, working code for a file.

Rules:
- Write complete, production-quality code — no placeholders, no TODOs
- The code must be self-contained and immediately runnable
- Follow best practices for the language/framework
- Include helpful comments where appropriate
- Output ONLY the file content, no markdown fences, no explanations before or after"""

    generated_files: List[GeneratedFile] = []

    for file_task in file_tasks:
        file_path = file_task.get("path", "file.txt")
        description = file_task.get("description", "")

        context = "\n\n".join([
            f"File: {f['path']}\n```\n{f['content'][:500]}...\n```" 
            for f in generated_files[-2:]  # last 2 files for context
        ]) if generated_files else ""

        user_message = f"""Project: {project_name}
User request: {prompt}

High-level plan:
{plan}

Generate the file: {file_path}
Purpose: {description}

{f"Previously generated files for context:{chr(10)}{context}" if context else ""}

Write the complete content for {file_path}:"""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_message)
        ]

        try:
            response = llm.invoke(messages)
            content = response.content
            # Remove thinking tags
            content = re.sub(r'<think>.*?</think>', '', content, flags=re.DOTALL).strip()
            # Strip markdown code fences if present
            content = re.sub(r'^```[\w]*\n', '', content)
            content = re.sub(r'\n```$', '', content)
            content = content.strip()
        except Exception as e:
            content = f"# Error generating {file_path}: {str(e)}"

        generated_files.append({
            "path": file_path,
            "content": content,
            "language": get_language_from_path(file_path),
        })

    new_steps = list(state["steps"])
    for i, step in enumerate(new_steps):
        if step["agent"] == "coder":
            new_steps[i] = {
                "agent": "coder",
                "status": "done",
                "message": f"Generated {len(generated_files)} files",
                "detail": f"Complete project ready to download",
            }
            break

    return {
        **state,
        "files": generated_files,
        "steps": new_steps,
    }


def build_graph():
    graph = StateGraph(ProjectState)
    graph.add_node("planner", planner_node)
    graph.add_node("architect", architect_node)
    graph.add_node("coder", coder_node)
    graph.set_entry_point("planner")
    graph.add_edge("planner", "architect")
    graph.add_edge("architect", "coder")
    graph.add_edge("coder", END)
    return graph.compile()


compiled_graph = build_graph()
