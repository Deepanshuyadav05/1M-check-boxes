import http from "node:http";
import express from 'express'
import path from 'node:path'
import {Server} from 'socket.io'
import {publisher, subscriber, redis} from "./redis-connection.js";

const checkBoxSize = 100
const checkBoxKey = 'check-box-state-v1'

const rateLimitingHashMap = new Map()

/*const state = {
    checkBoxes: (new Array(checkBoxSize).fill(false))  //handled on redis
}*/

async function main() {
    const app = express()
    const server = http.createServer(app)

    //subscribing our server to redis server
    await subscriber.subscribe('internal-server-checkbox-change')
    subscriber.on('message', (channel, message) => {
        if(channel === 'internal-server-checkbox-change') {
            const {index, checked} = JSON.parse(message)  //when we send we send json.stringify hence we need to parse it when using
            //send back the message
            io.emit('server-checkbox-change', {index, checked})
            //updating states in the states object of checkboxes
            // state.checkBoxes[index] = checked  //handled on redis
        }
    })

    //io server
    const io = new Server(server)

    //socket IO handler
    io.on('connection', (socket) => {
        console.log('a user connected', socket.id)

        socket.on('client-checkbox-change', async (data) => {
            console.log(`[socket:${socket.id}:client-checkbox-change`, data)
            //send back the message
            // io.emit('server-checkbox-change', data)
            //updating states in the states object of checkboxes
            // state.checkBoxes[data.index] = data.checked

            //rate limiting
            const lastOperationTime = rateLimitingHashMap.get(socket.id)
            if(lastOperationTime){
                const timeElapsed = Date.now() - lastOperationTime
                if(timeElapsed < 5*1000){
                    //handel this emit on frontend also
                    socket.emit('server-error-rate-limit-exceeded', {error: 'Rate limit exceeded please wait'})
                    return
                }
            }
            rateLimitingHashMap.set(socket.id, Date.now())


            const existingState = await redis.get(checkBoxKey)
            if(existingState) {
                const remoteData = JSON.parse(existingState)
                remoteData[data.index] = data.checked
                redis.set(checkBoxKey, JSON.stringify(remoteData))
            }else{
                redis.set(checkBoxKey, JSON.stringify(new Array(checkBoxSize).fill(false)))

            }



            //send data to redis server
            publisher.publish('internal-server-checkbox-change', JSON.stringify(data))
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
    app.get('/checkboxes', async (req, res) => {
        const existingState = await redis.get(checkBoxKey)
        if(existingState) {
            const remoteData = JSON.parse(existingState)
            return res.json({checkBoxes:remoteData})
        }else{
            return res.json({checkBoxes: new Array(checkBoxSize).fill(false)})
        }
    })


    const PORT =  process.env.PORT || 3000;
    //listening to server
    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`)
    })
}
main()