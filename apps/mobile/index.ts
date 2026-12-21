import { registerGlobals } from "@livekit/react-native";
import { registerRootComponent } from "expo";
import App from "./App";

// LiveKit'in WebRTC altyapısını hazırlar; her şeyden önce çağrılmalı
registerGlobals();

registerRootComponent(App);
