const express = require('express');
const cors = require('cors');
const connectDB = require('./config');
const { User, Dispute } = require('./Schema');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Resolve Now Backend API is running' });
});

// User routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create new user (password should be hashed in production)
    const user = new User({
      name,
      email,
      password, // In production, hash this with bcrypt
      role: role || 'user'
    });

    await user.save();
    res.status(201).json({ message: 'User registered successfully', user: { id: user._id, name, email, role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user || user.password !== password) { // In production, use bcrypt.compare
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({ message: 'Login successful', user: { id: user._id, name: user.name, email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Dispute routes
app.get('/api/disputes', async (req, res) => {
  try {
    const disputes = await Dispute.find().populate('parties.user', 'name email').populate('mediator', 'name email');
    res.json(disputes);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/disputes', async (req, res) => {
  try {
    const { title, description, category, parties } = req.body;
    
    const dispute = new Dispute({
      title,
      description,
      category,
      parties
    });

    await dispute.save();
    await dispute.populate('parties.user', 'name email');
    
    res.status(201).json({ message: 'Dispute created successfully', dispute });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/disputes/:id', async (req, res) => {
  try {
    const dispute = await Dispute.findById(req.params.id)
      .populate('parties.user', 'name email')
      .populate('mediator', 'name email')
      .populate('messages.sender', 'name email');
    
    if (!dispute) {
      return res.status(404).json({ message: 'Dispute not found' });
    }
    
    res.json(dispute);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.post('/api/disputes/:id/messages', async (req, res) => {
  try {
    const { senderId, content } = req.body;
    
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({ message: 'Dispute not found' });
    }

    dispute.messages.push({
      sender: senderId,
      content,
      timestamp: new Date()
    });

    dispute.updatedAt = new Date();
    await dispute.save();
    
    res.json({ message: 'Message added successfully', dispute });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
