#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde::{Deserialize, Serialize};
use std::{fs, io::{BufRead, BufReader}, process::{Child, Command, Stdio}, sync::Mutex, time::Duration};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent, menu::{Menu, MenuItem}, tray::{TrayIconBuilder, TrayIconEvent, MouseButton, MouseButtonState}};
#[derive(Clone, Serialize, Deserialize)]
struct Endpoint { port: u16, token: String }
#[derive(Default)]
struct Engine { endpoint: Mutex<Option<Endpoint>>, child: Mutex<Option<Child>> }
impl Engine {
    fn send(&self, action: &str) -> Result<(), String> {
        let ep = self.endpoint.lock().map_err(|e|e.to_string())?.clone().ok_or("Motor no disponible")?;
        reqwest::blocking::Client::builder().timeout(Duration::from_secs(5)).build().map_err(|e|e.to_string())?
            .post(format!("http://127.0.0.1:{}/command", ep.port)).bearer_auth(ep.token).json(&serde_json::json!({"type":action})).send().and_then(|r|r.error_for_status()).map_err(|e|e.to_string())?;
        Ok(())
    }
    fn kill(&self) { if let Ok(mut child)=self.child.lock(){if let Some(mut c)=child.take(){let _=c.kill();let _=c.wait();}} }
}
impl Drop for Engine { fn drop(&mut self){self.kill();} }
#[tauri::command]
fn engine_endpoint(state:State<'_,Engine>)->Result<Endpoint,String>{state.endpoint.lock().map_err(|e|e.to_string())?.clone().ok_or("Motor iniciando".into())}
#[tauri::command]
async fn engine_request(app: AppHandle, path: String, command: Option<serde_json::Value>) -> Result<serde_json::Value,String> {
    if !(path == "/state" || path.starts_with("/state?selected=") || path == "/command") { return Err("Ruta inválida".into()); }
    tauri::async_runtime::spawn_blocking(move || {
        let ep = engine_endpoint(app.state::<Engine>())?;
        let client = reqwest::blocking::Client::builder().timeout(Duration::from_secs(10)).build().map_err(|e|e.to_string())?;
        let url = format!("http://127.0.0.1:{}{}",ep.port,path);
        let request = match command { Some(c) => client.post(url).json(&c), None => client.get(url) };
        let response = request.bearer_auth(ep.token).send().map_err(|e|e.to_string())?;
        let status = response.status();
        let data: serde_json::Value = response.json().map_err(|e|e.to_string())?;
        if !status.is_success() { return Err(data["error"].as_str().unwrap_or("Error del motor").to_string()); }
        Ok(data)
    }).await.map_err(|e|e.to_string())?
}
#[tauri::command]
fn minimize_window(app:AppHandle)->Result<(),String>{app.get_webview_window("main").ok_or("Ventana no disponible")?.minimize().map_err(|e|e.to_string())}
#[tauri::command]
fn hide_window(app:AppHandle)->Result<(),String>{app.get_webview_window("main").ok_or("Ventana no disponible")?.hide().map_err(|e|e.to_string())}
#[tauri::command]
fn quit_app(app:AppHandle){let state=app.state::<Engine>();let handle=app.clone();drop(state);std::thread::spawn(move||{let state=handle.state::<Engine>();let _=state.send("shutdown");state.kill();handle.exit(0);});}
fn show(app:&AppHandle){if let Some(w)=app.get_webview_window("main"){let _=w.show();let _=w.unminimize();let _=w.set_focus();}}
fn start(app:AppHandle)->Result<(),Box<dyn std::error::Error>> {
    let runtime=app.path().resource_dir()?.join("runtime");
    let data=app.path().app_data_dir()?;fs::create_dir_all(&data)?;
    let stderr=fs::OpenOptions::new().create(true).append(true).open(data.join("engine-host.log"))?;
    let mut command=Command::new(runtime.join("node.exe"));
    command.arg(runtime.join("build/engine/server.js")).current_dir(&runtime).env("LIQUIDBRINX_HOME",data).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::from(stderr));
    #[cfg(windows)] {use std::os::windows::process::CommandExt;command.creation_flags(0x08000000);}
    let mut child=command.spawn()?;let stdout=child.stdout.take().ok_or("Sin stdout del motor")?;
    *app.state::<Engine>().child.lock().map_err(|_|"Bloqueo del motor")?=Some(child);
    std::thread::spawn(move||{let reader=BufReader::new(stdout);for line in reader.lines().map_while(Result::ok){if let Ok(ep)=serde_json::from_str::<Endpoint>(&line){if let Ok(mut guard)=app.state::<Engine>().endpoint.lock(){*guard=Some(ep);}}}if let Ok(mut guard)=app.state::<Engine>().endpoint.lock(){*guard=None;}});
    Ok(())
}
fn main(){
    tauri::Builder::default().plugin(tauri_plugin_single_instance::init(|app,_,_|show(app))).manage(Engine::default())
    .invoke_handler(tauri::generate_handler![engine_endpoint,engine_request,minimize_window,hide_window,quit_app])
    .setup(|app|{
        let open=MenuItem::with_id(app,"open","Abrir LiquidBrinx",true,None::<&str>)?;
        let stop=MenuItem::with_id(app,"stop","Detener todo",true,None::<&str>)?;
        let exit=MenuItem::with_id(app,"exit","Salir",true,None::<&str>)?;
        let menu=Menu::with_items(app,&[&open,&stop,&exit])?;
        let mut tray=TrayIconBuilder::new().menu(&menu).tooltip("LiquidBrinx").show_menu_on_left_click(false)
          .on_menu_event(|app,event|match event.id.as_ref(){"open"=>show(app),"stop"=>{let handle=app.clone();std::thread::spawn(move||{let _=handle.state::<Engine>().send("stopAll");});},"exit"=>quit_app(app.clone()),_=>{}})
          .on_tray_icon_event(|tray,event|{if let TrayIconEvent::Click{button:MouseButton::Left,button_state:MouseButtonState::Up,..}=event{show(tray.app_handle());}});
        if let Some(icon)=app.default_window_icon(){tray=tray.icon(icon.clone());}tray.build(app)?;
        if let Err(e)=start(app.handle().clone()){let _=app.emit("engine-error",e.to_string());}
        Ok(())
    }).on_window_event(|window,event|{if let WindowEvent::CloseRequested{api,..}=event{api.prevent_close();let _=window.emit("request-close",());}})
    .run(tauri::generate_context!()).expect("No se pudo iniciar LiquidBrinx");
}
