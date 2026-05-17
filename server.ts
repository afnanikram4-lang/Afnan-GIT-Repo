import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";

// Simple in-memory "database"
let students: any[] = [];

// Try to load initial data if exists
const DATA_FILE = path.join(process.cwd(), "students.json");
if (fs.existsSync(DATA_FILE)) {
  try {
    students = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch (e) {
    console.error("Failed to load students data", e);
  }
}

function saveStudents() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
  } catch (e) {
    console.error("Failed to save students data", e);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Register a student
  app.post("/api/register", (req, res) => {
    const { name, email, password, studentId, course } = req.body;
    
    if (!name || !email || !password || !studentId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (students.find(s => s.email === email)) {
      return res.status(400).json({ error: "Student with this email already exists" });
    }

    const newStudent = { 
      id: Date.now(), 
      name, 
      email, 
      password, // In a real app, hash this!
      studentId, 
      course,
      registeredAt: new Date().toISOString()
    };

    students.push(newStudent);
    saveStudents();

    res.status(201).json({ message: "Student registered successfully", student: { name, email, studentId } });
  });

  // Login
  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;
    const student = students.find(s => s.email === email && s.password === password);

    if (student) {
      // In a real app, use JWT. For now, just return a success and user info.
      res.json({ 
        message: "Login successful", 
        student: { id: student.id, name: student.name, email: student.email } 
      });
    } else {
      res.status(401).json({ error: "Invalid email or password" });
    }
  });

  // Fetch all students (for dashboard display)
  app.get("/api/students", (req, res) => {
    // Return students without passwords
    const publicData = students.map(({ password, ...s }) => s);
    res.json(publicData);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    
    // Explicitly handle the routes for multi-page
    app.get("/login", (req, res) => res.sendFile(path.join(distPath, "login.html")));
    app.get("/register", (req, res) => res.sendFile(path.join(distPath, "register.html")));
    app.get("/dashboard", (req, res) => res.sendFile(path.join(distPath, "dashboard.html")));
    
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    console.log("Note: Although a Python backend was requested, this project uses an Express (Node.js) server to ensure compatibility with the live preview environment.");
  });
}

startServer();
