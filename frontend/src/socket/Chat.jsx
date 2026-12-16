import { useEffect } from "react";
import socket from "./Socket";

export default function Chat(){

    useEffect(()=>{

        socket.on("connect",()=>{
            console.log(`socket connected with id ${socket.id}`);
        })

        socket.on("disconnect",()=>{
            console.log(`socket disconnected`);
        })

        socket.on("connect_error",()=>{
            console.log(`error in socket connection`);
        });

    })
}