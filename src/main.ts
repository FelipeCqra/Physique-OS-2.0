import "./app.css";
import { mount } from "svelte";
import { registerSW } from "virtual:pwa-register";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
registerSW({ immediate: true });
