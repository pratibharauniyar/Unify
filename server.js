const path = require('path');
require('dotenv').config();
const express = require('express');
const { graphqlHTTP } = require('express-graphql');

const connectDB = require('./config/db');
const noticeRoutes = require('./routes/noticeRoutes');
const studentRoutes = require('./routes/studentRoutes');
const schema = require('./graphql/schema');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// REST API Routes
app.use('/api/notices', noticeRoutes);
app.use('/api/students', studentRoutes);

// GraphQL Endpoint
app.use(
  '/graphql',
  graphqlHTTP({
    schema,
    graphiql: true,
  })
);

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Unify main server running at http://localhost:${PORT}`);
    console.log(`GraphiQL IDE available at http://localhost:${PORT}/graphql`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
