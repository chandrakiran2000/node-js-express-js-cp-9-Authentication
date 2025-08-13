const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const bcrypt = require('bcrypt')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'userData.db')

let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error : ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

app.post('/register/', async (request, response) => {
  const {username, name, password, gender, location} = request.body

  const hashedPassword = await bcrypt.hash(password, 10)
  const passwordLength = password.length

  const selectUserQuery = `
    SELECT 
      *
    FROM 
      user
    WHERE
     username = '${username}';
  `
  const dbUser = await db.get(selectUserQuery)

  if (dbUser === undefined) {
    // chakcing password length
    if (passwordLength < 5) {
      response.status(400)
      response.send('Password is too short')
    } else {
      // creating user in user table
      const createUserQuery = `
        INSERT INTO
          user(username, name, password, gender, location)
        VALUES 
        (
          '${username}',
          '${name}',
          '${hashedPassword}',
          '${gender}',
          '${location}'
        );
      `
      await db.run(createUserQuery)
      response.send('User created successfully')
    }
  } else {
    // user already registered
    response.status(400)
    response.send('User already exists')
  }
})

app.post('/login/', async (request, response) => {
  const {username, password} = request.body

  const selectUserQuery = `
    SELECT 
      *
    FROM 
      user 
    WHERE 
      username = '${username}';
    `
  const dbUser = await db.get(selectUserQuery)

  if (dbUser === undefined) {
    // user doesn't exist
    response.status(400)
    response.send('Invalid user')
  } else {
    //compare password and hashed password

    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if (isPasswordMatched === true) {
      // success msg
      response.send('Login success!')
    } else {
      // invalid password
      response.status(400)
      response.send('Invalid password')
    }
  }
})

app.put('/change-password/', async (request, response) => {
  const {username, oldPassword, newPassword} = request.body

  const selectUserQuery = `
    SELECT 
      *
    FROM 
      user 
    WHERE 
      username = '${username}';
  `

  const dbUser = await db.get(selectUserQuery)

  if (dbUser === undefined) {
    response.status(400)
    response.send('Invalid user')
  } else {
    // checking password
    const isPasswordMatched = await bcrypt.compare(oldPassword, dbUser.password)
    const passwordLength = newPassword.length

    if (passwordLength < 5) {
      response.status(400)
      response.send('Password is too short')
    } else {
      if (isPasswordMatched === true) {
        const hashedPassword = await bcrypt.hash(newPassword, 10)
        const changePasswordQuery = `
          UPDATE
            user
          SET
            password = '${hashedPassword}'
          WHERE
            username = '${username}';
        `
        await db.run(changePasswordQuery)
        response.send('Password updated')
      } else {
        response.status(400)
        response.send('Invalid current password')
      }
    }
  }
})

module.exports = app
