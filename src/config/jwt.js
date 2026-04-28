const jwt = require("jsonwebtoken")
const { JWT_SECRET } = require('./config')

function accessTokenGeneration(payload){
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' })
}

function refreshTokenGeneration(payload){
    return jwt.sign(payload, JWT_SECRET, {expiresIn: '7d'})
}

function verifyToken(token){
    try{
        return jwt.verify(token, JWT_SECRET)
    } catch (error) {
        throw new Error("Invalid token")
    }
}
module.exports = { accessTokenGeneration, refreshTokenGeneration, verifyToken }