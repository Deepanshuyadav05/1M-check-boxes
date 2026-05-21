import Redis from 'ioredis'

//Making connection with Redis Server
//The limitation of Radius is that on one connection it can only publish or subscribe. Hence we have to create two connections: one for publish and one for subscribe

function createRedisConnection(){
    return new Redis({
        host: 'localhost',
        port: 6379,
    })
}

export const publisher =  createRedisConnection()

export const subscriber =  createRedisConnection()

//for read's and write's (state)
export const redis = createRedisConnection()