const cookieParser = require('cookie-parser')
const express = require('express')
const morgan = require('morgan')
const authRotes = require('./routes/auth.route')
const app  = express()

app.use(express.json())
app.use(cookieParser())
app.use(morgan('dev'))
app.use('/api/auth', authRotes)

module.exports = app