const WebSocket = require('../../mobile/node_modules/ws')
const fs = require('node:fs')
const [port, key, channel, file] = process.argv.slice(2)
const socket = new WebSocket('ws://127.0.0.1:'+port+'/app/'+key+'?protocol=7&client=js&version=8.4.0',{origin:'http://localhost'})
const timer = setTimeout(()=>process.exit(2),15000)
socket.on('message',raw=>{
  const {event,data}=JSON.parse(raw)
  if(event==='pusher:connection_established'){
    console.log(JSON.parse(data).socket_id)
    const interval=setInterval(()=>{
      if(!fs.existsSync(file))return
      const auth=fs.readFileSync(file,'utf8')
      if(!auth)return
      clearInterval(interval)
      socket.send(JSON.stringify({event:'pusher:subscribe',data:{auth,channel}}))
    },50)
  } else if(event==='pusher_internal:subscription_succeeded'){
    console.log('subscribed')
  } else if(event==='message.created'){
    console.log(JSON.parse(data).id)
    clearTimeout(timer)
    socket.close()
  } else if(event==='pusher:error'){
    console.error(data)
    process.exit(3)
  }
})
