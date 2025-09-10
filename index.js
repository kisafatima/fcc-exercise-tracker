const express = require('express')
const crypto = require('crypto');

const app = express()
const cors = require('cors')
require('dotenv').config()

app.use(cors())
app.use(express.urlencoded({ extended: true }));

app.use(express.static('public'))
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

function generateId(length) {
  return crypto
    .randomBytes(length)
    .toString('base64')
    .replace('/[^a-zA-Z0-9]/g', '')
    .substring(0, length);
}

let users =[];
let logs = [];
let log = [];
let count = 0;

app.post('/api/users', function(req, res){
  const username = req.body.username
  const id = generateId(24); 
  let user ={
     "_id": id,
    "username": username
  }
  users.push(user)
  logs.push({...user, log: log, count: count})
  res.json(user)
});

app.get('/api/users', function(req, res){
  res.json(users)
});


app.post('/api/users/:_id/exercises', function(req, res){
  const _id= req.params._id
  const duration= req.body.duration
  const description = req.body.description
  let date = req.body.date

  if (date === null || date === undefined || isNaN(new Date(date).getTime())){
    date = new Date();
  } else {
    date = new Date(date);
  }
  const user = users.find(u => u._id === _id);
  
  const exercise = {
    "date": date.toDateString(),
    "duration": Number(duration),
    "description": description,
  }

  logs = logs.map(
    user => {
      if (user._id === _id){
        return { ...user ,log: [...user.log, exercise ] }
      } else{
          return user
      }})
  if (user){
    return  res.json({
    ...user,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date
  });
  } else{
    return res.json("User not found")
  } 

});

app.get('/api/users/:_id/logs', function(req, res) {
  const id = req.params._id;
  const { from, to, limit } = req.query;

  const userlog = logs.find(entry => entry._id == id);
  if (!userlog) {
    return res.json("User not found");
  }

  // clone logs and ensure date is a string
  let filteredLogs = userlog.log.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: new Date(ex.date).toDateString()   // ✅ force to string
  }));

  // filter by from/to
  if (from) {
    const fromDate = new Date(from);
    filteredLogs = filteredLogs.filter(ex => new Date(ex.date) >= fromDate);
  }

  if (to) {
    const toDate = new Date(to);
    filteredLogs = filteredLogs.filter(ex => new Date(ex.date) <= toDate);
  }

  // apply limit
  if (limit) {
    filteredLogs = filteredLogs.slice(0, Number(limit));
  }

  res.json({
    _id: userlog._id,
    username: userlog.username,
    count: filteredLogs.length,
    log: filteredLogs
  });
});


const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
