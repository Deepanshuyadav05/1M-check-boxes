import http from "node:http";
import express from 'express'
import path from 'node:path'
import {Server} from 'socket.io'

const checkBoxSize = 100
const state = {
    checkBoxes: new Array(checkBoxSize).fill(false)
}

async function main() {
    const app = express()
    const server = http.createServer(app)

    //io server
    const io = new Server(server)

    //socket IO handler
    io.on('connection', (socket) => {
        console.log('a user connected', socket.id)

        socket.on('client-checkbox-change', (data) => {
            console.log(`[socket:${socket.id}:client-checkbox-change`, data)
            //send back the message
            io.emit('server-checkbox-change', data)
            //updating states in the states object of checkboxes
            state.checkBoxes[data.index] = data.checked

        })
    })




    //By default what happens is Express doesn't allow the user to access any of our project files
    //If we want the user to get access to some file, then we have to tell Express about that
    //To do that we will use a middleware that is 'express.static'
    //express.static() is a built-in middleware function used to serve static files.
    // Static files are the files that don't change dynamically when a user requests them—things like HTML files, CSS stylesheets, JavaScript files running in the browser, images, fonts, and PDFs
    //Without this middleware, if someone tries to access an image or a CSS file hosted on your server, Express won't know how to handle it and will return a 404 Not Found error.
    //How to Use It
    // You pass the name of the directory containing your static assets to express.static(). It is highly recommended to combine it with Node's built-in path module to ensure the file path is calculated correctly, regardless of what operating system or folder your server is running from.
    //If we don't pass any file name while requesting, then by default it will search for index.html file
    app.use(express.static(path.resolve('./public')))
    app.get('/health', (req, res) => res.send('ok'))
    app.get('/checkboxes', (req, res) => res.json({checkBoxes: state.checkBoxes}))


    //listening to server
    server.listen(3000, () => {
        console.log(`Server is running on port 3000`)
    })
}
main()