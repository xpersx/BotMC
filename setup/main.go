package main
import (
 "archive/zip"
 "bytes"
 _ "embed"
 "errors"
 "io"
 "os"
 "os/exec"
 "fmt"
 "path/filepath"
 "strings"
 "syscall"
 "unsafe"
)
//go:embed bundle.zip
var bundle []byte
func msg(s string) {
 p,_:=syscall.UTF16PtrFromString(s)
 t,_:=syscall.UTF16PtrFromString("LiquidBrinx Setup")
 syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0,uintptr(unsafe.Pointer(p)),uintptr(unsafe.Pointer(t)),16)
}
func run() error {
 d,e:=os.MkdirTemp("","LiquidBrinxSetup-")
 if e!=nil{return e}
 defer os.RemoveAll(d)
 z,e:=zip.NewReader(bytes.NewReader(bundle),int64(len(bundle)))
 if e!=nil{return e}
 for _,f:=range z.File {
  clean:=filepath.Clean(filepath.FromSlash(f.Name))
  if filepath.IsAbs(clean)||clean==".."||strings.HasPrefix(clean,".."+string(filepath.Separator)){return errors.New("ruta no segura en el instalador")}
  p:=filepath.Join(d,clean)
  if f.FileInfo().IsDir() {
   if e=os.MkdirAll(p,0700);e!=nil{return e}
   continue
  }
  if e=os.MkdirAll(filepath.Dir(p),0700);e!=nil{return e}
  r,err:=f.Open();if err!=nil{return err}
  w,err:=os.Create(p);if err!=nil{r.Close();return err}
  _,err=io.Copy(w,r)
  closeErr:=w.Close()
  r.Close()
  if err!=nil{return err}
  if closeErr!=nil{return closeErr}
 }
 c:=exec.Command("powershell.exe","-NoProfile","-ExecutionPolicy","Bypass","-File",filepath.Join(d,"install.ps1"))
 c.SysProcAttr=&syscall.SysProcAttr{HideWindow:true}
 output,err:=c.CombinedOutput()
 if err!=nil{return fmt.Errorf("PowerShell: %w; %s",err,string(output))}
 return nil
}
func main(){if e:=run();e!=nil{msg("Setup no completado: "+e.Error())}}
