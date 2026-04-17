const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs")
async function register(req, res){
    try{
        const {username, email, password, role="user"} = req.body
        if(!username || !email || !password){
            return res.status(400).json({message:"All fields are required"})
        }
        const existingUser = await userModel.findOne({$or:[{username}, {email}]})
        if(existingUser){
            return res.status(409).json({message:"User already exists"})
        }
        const hashedPassword = await bcrypt.hash(password, 10)
        const newUser = await userModel.create({username, email, password:hashedPassword, role})
        const token = jwt.sign({id:newUser._id, role:newUser.role}, process.env.JWT_SECRET, {expiresIn:"1h"})
        res.cookie("token", token)
        res.status(201).json({message:"User registered successfully", user:newUser, token})
    } catch (error) {
        console.log("Error registering user:", error.message)
        res.status(500).json({message:"Error registering user"})
    }
}

async function login(req, res){
    try{
        const{username, email, password} = req.body
        const user = await userModel.findOne({$or:[{username}, {email}]})
        if(!user){
            return res.status(404).json({message:"User not found"})
        }
        const isPasswordValid = await bcrypt.compare(password, user.password)

        if(!isPasswordValid){
            return res.status(401).json({message:"Invalid credentials"})
        }
        const token = jwt.sign({id:user._id, role:user.role}, process.env.JWT_SECRET, {expiresIn:"1h"})
        res.cookie("token", token)
        res.status(200).json({message:"Login successful", user, token})
    }catch(error){
        console.log("Error logging in user:", error.message)
        res.status(500).json({message:"Error logging in user"})
    }
}
async function logout(req, res){
    res.clearCookie("token")
    res.status(200).json({message:"Logout successful"})
}
module.exports = {register, login, logout}