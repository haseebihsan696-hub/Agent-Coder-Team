Multi-Agent Coding Assistant
Project Overview

The Multi-Agent Coding Assistant is an AI-powered software development system that converts natural language requirements into complete working software projects automatically. Instead of using a single AI model, the system uses multiple specialized AI agents that collaborate like a real software engineering team.

For example, a user can enter:

"Build a calculator web app with add, subtract, multiply, and divide buttons."

The system analyzes the request, designs the project structure, generates all required files, writes the code, and produces a runnable application.

Problem Statement

Traditional code-generation chatbots generate code snippets but struggle to create complete multi-file applications.

The objective of this project is to develop a Multi-Agent AI System capable of:

Understanding software requirements
Planning project architecture
Creating project files
Writing source code
Generating complete applications automatically
Objectives
Primary Objectives
Convert natural language prompts into software projects
Generate multi-file applications automatically
Simulate a software development team using AI agents
Reduce software development time
Secondary Objectives
Improve code organization
Enable automated project generation
Demonstrate Agentic AI concepts
Provide downloadable project outputs
System Architecture
4

The system consists of three main agents:

1. Planner Agent
Responsibilities
Receives user requirements
Understands project goals
Creates development roadmap
Determines technologies needed
Example

Input:

Build a calculator web app.

Output:

Project Type: Web Application

Features:
- Addition
- Subtraction
- Multiplication
- Division

Required Files:
- index.html
- style.css
- script.js
2. Architect Agent
Responsibilities
Receives plan from Planner Agent
Designs project structure
Assigns responsibilities to files
Creates engineering tasks
Example
index.html
- Create user interface

style.css
- Design calculator layout

script.js
- Implement calculator logic
3. Coder Agent
Responsibilities
Generates source code
Writes code into files
Ensures project completeness
Example
function add(a,b){
   return a+b;
}

The generated code is automatically saved into project files.

Workflow
User Prompt
      │
      ▼
Planner Agent
      │
      ▼
Architect Agent
      │
      ▼
Coder Agent
      │
      ▼
Generated Project Files
      │
      ▼
Download / Run Project
Technology Stack
AI Agent Framework
LangGraph
OR
CrewAI
Programming Language
Python
Frontend
Streamlit
or React-based web interface
LLM
Qwen 3
Kimi K2
API Provider
Groq Cloud
Key Features
Requirement Analysis

Converts user instructions into structured development plans.

Multi-Agent Collaboration

Different AI agents perform specialized tasks.

Automated Code Generation

Creates complete source code automatically.

Multi-File Support

Generates:

HTML
CSS
JavaScript
Python
APIs
Backend services
Project Download

Users can download generated projects as ZIP files.

Local Execution

Generated applications can run directly on local machines.

Example Use Case
User Prompt
Build a To-Do List Web App
Generated Files
project/
│
├── index.html
├── style.css
├── script.js
└── README.md
Generated Features
Add Tasks
Delete Tasks
Mark Complete
Responsive Design
Benefits
Faster software development
Reduced manual coding effort
Better project organization
Demonstrates Agentic AI concepts
Suitable for rapid prototyping
Future Enhancements
Debugging Agent
Testing Agent
Security Review Agent
Database Agent
Deployment Agent
Docker Integration
GitHub Integration
CI/CD Pipeline Generation
