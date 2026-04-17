const jwt = require("jsonwebtoken")

function authArtist(req, res, next){
    const token = req.cookies.token
    if(!token){
        return res.status(401).json({message:"Unauthorized"})
    }
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        if(decoded.role !== "artist"){
            return res.status(403).json({message:"Forbidden: Only artists can perform this action"})
        }
        req.user = decoded
        next()
    }catch(error){
        console.log("Token verification failed:", error.message)
        res.status(401).json({message:"Invalid token"})
    }
}

function authUser(req, res, next){
    const token = req.cookies.token
    if(!token){
        return res.status(401).json({message:"Unauthorized"})
    }
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        if(decoded.role !== "user"){
            return res.status(403).json({message:"Forbidden: Only users can perform this action"})
        }
        req.user = decoded
        next()
    }catch(error){
        console.log("Token verification failed:", error.message)
        res.status(401).json({message:"Invalid token"})
    }
}
module.exports = {authArtist, authUser}