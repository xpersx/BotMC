package main
import("archive/zip";"bytes";_ "embed";"io";"os";"os/exec";"path/filepath";"syscall";"unsafe")
//go:embed bundle.zip
var bundle []byte
func msg(s string){p,_:=syscall.UTF16PtrFromString(s);t,_:=syscall.UTF16PtrFromString("LiquidBrinx Setup");syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0,uintptr(unsafe.Pointer(p)),uintptr(unsafe.Pointer(t)),16)}
func run()error{d,e:=os.MkdirTemp("","LiquidBrinxSetup-");if e!=nil{return e};defer os.RemoveAll(d);z,e:=zip.NewReader(bytes.NewReader(bundle),int64(len(bundle)));if e!=nil{return e};for _,f:=range z.File{p:=filepath.Join(d,f.Name);if e=os.MkdirAll(filepath.Dir(p),0700);e!=nil{return e};r,e:=f.Open();if e!=nil{return e};w,e:=os.Create(p);if e!=nil{r.Close();return e};_,e=io.Copy(w,r);w.Close();r.Close();if e!=nil{return e}};c:=exec.Command("powershell.exe","-NoProfile","-ExecutionPolicy","Bypass","-File",filepath.Join(d,"install.ps1"));c.SysProcAttr=&syscall.SysProcAttr{HideWindow:true};return c.Run()}
func main(){if e:=run();e!=nil{msg("Setup no completado: "+e.Error())}}
