const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const DB_PATH = path.join(__dirname, 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';
const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors());
app.use(express.json());

// helper: read/write DB
function readDB(){
  const raw = fs.readFileSync(DB_PATH);
  return JSON.parse(raw);
}
function writeDB(obj){
  fs.writeFileSync(DB_PATH, JSON.stringify(obj, null, 2));
}

function generateId(collection){
  return Date.now().toString(36) + Math.floor(Math.random()*1000).toString(36);
}

// Auth middleware
function authMiddleware(req, res, next){
  const auth = req.headers.authorization;
  if(!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
  const token = auth.split(' ')[1];
  try{
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // contains id and email
    next();
  }catch(err){
    return res.status(401).json({ message: 'Invalid token' });
  }
}

// Routes
app.post('/api/users/register', async (req, res) => {
  const { name, email, password } = req.body;
  if(!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });
  const db = readDB();
  const exists = db.users.find(u => u.email === email.toLowerCase());
  if(exists) return res.status(400).json({ message: 'Email already registered' });
  const hash = await bcrypt.hash(password, 10);
  const newUser = { id: generateId('users'), name, email: email.toLowerCase(), password: hash };
  db.users.push(newUser);
  writeDB(db);
  const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: newUser.id, name: newUser.name, email: newUser.email }});
});

app.post('/api/users/login', async (req, res) => {
  const { email, password } = req.body;
  if(!email || !password) return res.status(400).json({ message: 'Missing fields' });
  const db = readDB();
  const user = db.users.find(u => u.email === email.toLowerCase());
  if(!user) return res.status(400).json({ message: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(400).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email }});
});

// Tasks routes (protected)
app.get('/api/tasks', authMiddleware, (req, res) => {
  const db = readDB();
  const tasks = db.tasks.filter(t => t.user === req.user.id);
  res.json(tasks);
});

app.post('/api/tasks', authMiddleware, (req, res) => {
  const { title, description, priority, deadline } = req.body;
  if(!title) return res.status(400).json({ message: 'Title required' });
  const db = readDB();
  const newTask = {
    id: generateId('tasks'),
    user: req.user.id,
    title,
    description: description || '',
    priority: priority || 'Low',
    deadline: deadline || null,
    status: 'Pending',
    createdAt: new Date().toISOString()
  };
  db.tasks.push(newTask);
  writeDB(db);
  res.status(201).json(newTask);
});

app.put('/api/tasks/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  const task = db.tasks.find(t => t.id === id && t.user === req.user.id);
  if(!task) return res.status(404).json({ message: 'Task not found' });
  const { title, description, priority, deadline, status } = req.body;
  if(title !== undefined) task.title = title;
  if(description !== undefined) task.description = description;
  if(priority !== undefined) task.priority = priority;
  if(deadline !== undefined) task.deadline = deadline;
  if(status !== undefined) task.status = status;
  writeDB(db);
  res.json(task);
});

app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = readDB();
  const idx = db.tasks.findIndex(t => t.id === id && t.user === req.user.id);
  if(idx === -1) return res.status(404).json({ message: 'Task not found' });
  const removed = db.tasks.splice(idx,1);
  writeDB(db);
  res.json({ message: 'Deleted', task: removed[0]});
});

// basic health
app.get('/', (req, res) => res.send({ ok: true, version: 'taskmate-backend' }));

app.listen(PORT, () => console.log('Server started on port', PORT));
