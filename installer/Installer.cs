// ACRION OS installer. One file, no dependencies beyond the .NET Framework that ships with Windows 10 and 11.
// The app itself is a zip added to the end of this exe by build.ps1. A copy without the zip becomes the uninstaller.
using System; using System.Collections.Generic; using System.Diagnostics; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Imaging;
using System.IO; using System.IO.Compression; using System.Reflection; using System.Runtime.InteropServices; using System.Text; using System.Threading; using System.Windows.Forms; using Microsoft.Win32;
[assembly: AssemblyTitle("ACRION OS Setup")] [assembly: AssemblyProduct("ACRION OS")] [assembly: AssemblyVersion(Info.Version + ".0")]

static class App {
  public const string Name = "ACRION OS", Exe = "ACRION OS.exe", RegKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\ACRION OS", Magic = "ACRIONZ1";
  public static string Programs = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs");
  public static string Dir = Path.Combine(Programs, Name), Self = Assembly.GetExecutingAssembly().Location, Shots;
  static string StartLink { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), Name + ".lnk"); } }
  static string DeskLink { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Name + ".lnk"); } }
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

  [STAThread] static int Main(string[] args) {
    bool silent = false, remove = Path.GetFileName(Self).StartsWith("Uninstall", StringComparison.OrdinalIgnoreCase), fromTemp = false;
    foreach (string a in args) { if (a.Equals("/S", StringComparison.OrdinalIgnoreCase)) silent = true; else if (a == "/remove") { remove = true; fromTemp = true; } else if (a.StartsWith("/shots=")) Shots = a.Substring(7); }
    SetProcessDPIAware(); Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
    try {
      if (remove) return Uninstall(silent, fromTemp);
      if (silent) { new Setup().Run(delegate { }, delegate { return false; }); return 0; }
    } catch (Exception e) { if (!silent) MessageBox.Show(e.Message, Name, MessageBoxButtons.OK, MessageBoxIcon.Error); else Console.Error.WriteLine(e); return 1; }
    bool first; using (new Mutex(true, "ACRION-OS-Setup", out first)) { if (!first) return 0; Application.Run(new Stage()); }
    return 0;
  }

  static int Uninstall(bool silent, bool fromTemp) {
    if (!fromTemp) { // Windows can't delete a running exe, so carry on from a temporary copy
      if (!silent && MessageBox.Show("Remove ACRION OS from this PC?\n\nYour saved data stays, so you can reinstall later and carry on.", Name, MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return 0;
      string t = Path.Combine(Path.GetTempPath(), "acrion-remove-" + Guid.NewGuid().ToString("N") + ".exe"); File.Copy(Self, t, true); Process.Start(new ProcessStartInfo(t, "/remove" + (silent ? " /S" : "")) { UseShellExecute = false }); return 0;
    }
    Thread.Sleep(900); Close(Dir);
    foreach (string l in new[] { StartLink, DeskLink }) if (File.Exists(l)) File.Delete(l);
    if (File.Exists(Path.Combine(Dir, Exe))) Wipe(Dir);
    Registry.CurrentUser.DeleteSubKeyTree(RegKey, false);
    if (!silent) MessageBox.Show("ACRION OS has been removed. Your saved data is still on this PC.", Name);
    Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del \"" + Self + "\"") { CreateNoWindow = true, UseShellExecute = false }); return 0;
  }

  // Close anything running from a folder: ask nicely first
  public static void Close(string dir) {
    string root = dir.TrimEnd('\\') + "\\"; var l = new List<Process>();
    foreach (Process p in Process.GetProcesses()) { try { if (p.Id != Process.GetCurrentProcess().Id && p.MainModule.FileName.StartsWith(root, StringComparison.OrdinalIgnoreCase)) l.Add(p); } catch { } }
    if (l.Count == 0) return; string exe = Path.Combine(dir, Exe); // closing the window only hides it in the tray, so ask the app to quit
    if (File.Exists(exe)) try { Process.Start(new ProcessStartInfo(exe, "--quit") { UseShellExecute = false }); } catch { }
    foreach (Process p in l) try { if (!File.Exists(exe)) p.CloseMainWindow(); } catch { }
    DateTime until = DateTime.Now.AddSeconds(7); foreach (Process p in l) try { int ms = (int)(until - DateTime.Now).TotalMilliseconds; if (!p.WaitForExit(Math.Max(1, ms))) { p.Kill(); p.WaitForExit(3000); } } catch { }
  }
  public static void Wipe(string dir) { for (int i = 0; ; i++) try { if (Directory.Exists(dir)) Directory.Delete(dir, true); return; } catch (Exception) { if (i > 14) throw; Thread.Sleep(300); } }
  static void Link(string at) {
    Type t = Type.GetTypeFromProgID("WScript.Shell"); object sh = Activator.CreateInstance(t), k = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, sh, new object[] { at }); Type kt = k.GetType();
    kt.InvokeMember("TargetPath", BindingFlags.SetProperty, null, k, new object[] { Path.Combine(Dir, Exe) }); kt.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, k, new object[] { Dir }); kt.InvokeMember("Description", BindingFlags.SetProperty, null, k, new object[] { "Your life dashboard" }); kt.InvokeMember("Save", BindingFlags.InvokeMethod, null, k, null);
  }
  public static void Register(long bytes, long stub) {
    string un = Path.Combine(Dir, "Uninstall ACRION OS.exe");
    using (FileStream i = File.OpenRead(Self)) using (FileStream o = File.Create(un)) { byte[] b = new byte[81920]; long left = stub; while (left > 0) { int n = i.Read(b, 0, (int)Math.Min(b.Length, left)); if (n <= 0) break; o.Write(b, 0, n); left -= n; } }
    bool had = File.Exists(StartLink); Link(StartLink); if (!had || File.Exists(DeskLink)) Link(DeskLink); // an update doesn't bring back a desktop icon you deleted
    using (RegistryKey r = Registry.CurrentUser.CreateSubKey(RegKey)) {
      r.SetValue("DisplayName", Name); r.SetValue("DisplayVersion", Info.Version); r.SetValue("Publisher", Name); r.SetValue("DisplayIcon", Path.Combine(Dir, Exe)); r.SetValue("InstallLocation", Dir);
      r.SetValue("UninstallString", "\"" + un + "\""); r.SetValue("QuietUninstallString", "\"" + un + "\" /S"); r.SetValue("EstimatedSize", (int)(bytes / 1024), RegistryValueKind.DWord); r.SetValue("NoModify", 1, RegistryValueKind.DWord); r.SetValue("NoRepair", 1, RegistryValueKind.DWord);
    }
  }
  public static void Launch() { Process.Start(new ProcessStartInfo(Path.Combine(Dir, Exe)) { WorkingDirectory = Dir, UseShellExecute = true }); }
}

// A window onto part of a file, so the zip can be read straight from the end of this exe
class Slice : Stream {
  FileStream f; long start, len, pos; public Slice(FileStream f, long start, long len) { this.f = f; this.start = start; this.len = len; }
  public override bool CanRead { get { return true; } } public override bool CanSeek { get { return true; } } public override bool CanWrite { get { return false; } } public override long Length { get { return len; } }
  public override long Position { get { return pos; } set { pos = value; } } public override void Flush() { }
  public override int Read(byte[] b, int o, int c) { if (pos >= len) return 0; f.Position = start + pos; int n = f.Read(b, o, (int)Math.Min(c, len - pos)); pos += n; return n; }
  public override long Seek(long o, SeekOrigin w) { pos = w == SeekOrigin.Begin ? o : w == SeekOrigin.Current ? pos + o : len + o; return pos; }
  public override void SetLength(long v) { throw new NotSupportedException(); } public override void Write(byte[] b, int o, int c) { throw new NotSupportedException(); }
}

class Setup {
  public delegate void Tell(double part, string line);
  public void Run(Tell tell, Func<bool> cancelled) {
    string fresh = App.Dir + ".new", old = App.Dir + ".old";
    using (FileStream f = new FileStream(App.Self, FileMode.Open, FileAccess.Read, FileShare.Read)) {
      byte[] tail = new byte[16]; f.Seek(-16, SeekOrigin.End); f.Read(tail, 0, 16);
      if (Encoding.ASCII.GetString(tail, 8, 8) != App.Magic) throw new Exception("This installer is incomplete. Download it again.");
      long zipLen = BitConverter.ToInt64(tail, 0), stub = f.Length - 16 - zipLen, total = 0, done = 0;
      tell(0, "preparing"); App.Wipe(fresh); Directory.CreateDirectory(fresh); string root = Path.GetFullPath(fresh) + "\\";
      using (ZipArchive z = new ZipArchive(new Slice(f, stub, zipLen), ZipArchiveMode.Read)) {
        foreach (ZipArchiveEntry e in z.Entries) total += e.Length;
        DriveInfo d = new DriveInfo(Path.GetPathRoot(App.Dir)); if (d.AvailableFreeSpace < total + 50000000) throw new Exception("There isn't enough free space. ACRION OS needs about " + total / 1000000 + " MB.");
        byte[] b = new byte[262144];
        foreach (ZipArchiveEntry e in z.Entries) {
          string to = Path.GetFullPath(Path.Combine(fresh, e.FullName)); if (!to.StartsWith(root, StringComparison.OrdinalIgnoreCase)) throw new Exception("This installer is damaged. Download it again.");
          if (e.FullName.EndsWith("/") || e.FullName.EndsWith("\\")) { Directory.CreateDirectory(to); continue; }
          Directory.CreateDirectory(Path.GetDirectoryName(to));
          using (Stream i = e.Open()) using (FileStream o = File.Create(to)) { int n; while ((n = i.Read(b, 0, b.Length)) > 0) { if (cancelled()) { o.Close(); App.Wipe(fresh); return; } o.Write(b, 0, n); done += n; tell(.94 * done / total, "writing " + e.FullName.Replace('/', '\\')); } }
        }
      }
      tell(.95, "closing the old version"); App.Close(App.Dir); App.Wipe(old);
      if (Directory.Exists(App.Dir)) Directory.Move(App.Dir, old);
      try { Directory.Move(fresh, App.Dir); } catch { if (Directory.Exists(old) && !Directory.Exists(App.Dir)) Directory.Move(old, App.Dir); throw; }
      try { App.Wipe(old); } catch { }
      tell(.97, "adding shortcuts"); App.Register(total, stub);
      // ACRION OS used to be called LifeDeck. Its uninstaller leaves saved data alone, and ACRION OS picks that data up on first start.
      string ld = Path.Combine(App.Programs, "LifeDeck"), un = Path.Combine(ld, "Uninstall LifeDeck.exe");
      if (File.Exists(un)) { tell(.98, "replacing LifeDeck"); App.Close(ld); try { using (Process p = Process.Start(new ProcessStartInfo(un, "/S") { UseShellExecute = false })) p.WaitForExit(30000); } catch { } }
      tell(1, "ready");
    }
  }
}

class Stage : Form {
  const int GW = 10, GH = 18; int cols, rows, frames, fps, loop; byte[] film, glyphs; int[] px; Bitmap canvas; GCHandle pin; int shown = -1;
  readonly Stopwatch clock = Stopwatch.StartNew(); long skip; double part; string line = "starting", error; volatile bool done, stop, busy; float s; Button go, close; Font mono, small; readonly List<int> shots = new List<int>();
  [DllImport("user32.dll")] static extern bool ReleaseCapture(); [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l); [DllImport("user32.dll")] static extern bool SystemParametersInfo(int a, int b, ref bool c, int d);
  static byte[] Res(string n) { using (Stream r = Assembly.GetExecutingAssembly().GetManifestResourceStream(n)) using (MemoryStream m = new MemoryStream()) { r.CopyTo(m); return m.ToArray(); } }
  public Stage() {
    using (DeflateStream d = new DeflateStream(new MemoryStream(Res("hands.bin")), CompressionMode.Decompress)) using (MemoryStream m = new MemoryStream()) { d.CopyTo(m); film = m.ToArray(); }
    glyphs = Res("glyphs.bin"); cols = BitConverter.ToInt32(film, 4); rows = BitConverter.ToInt32(film, 8); frames = BitConverter.ToInt32(film, 12); fps = BitConverter.ToInt32(film, 16); loop = BitConverter.ToInt32(film, 20);
    px = new int[cols * GW * rows * GH]; for (int i = 0; i < px.Length; i++) px[i] = unchecked((int)0xFF000000); pin = GCHandle.Alloc(px, GCHandleType.Pinned); canvas = new Bitmap(cols * GW, rows * GH, cols * GW * 4, PixelFormat.Format32bppPArgb, pin.AddrOfPinnedObject());
    using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) s = g.DpiX / 96f; Rectangle wa = Screen.PrimaryScreen.WorkingArea; s = Math.Min(s, Math.Min(wa.Width / 1090f, wa.Height / 700f));
    Text = "ACRION OS Setup"; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen; BackColor = Color.Black; ForeColor = Color.White; DoubleBuffered = true; AutoScaleMode = AutoScaleMode.None; ClientSize = new Size(D(1080), D(690));
    try { Icon = Icon.ExtractAssociatedIcon(App.Self); } catch { }
    mono = new Font("Consolas", 17 * s, FontStyle.Bold, GraphicsUnit.Pixel); small = new Font("Consolas", 14 * s, FontStyle.Regular, GraphicsUnit.Pixel);
    go = Btn("Skip intro", D(1080 - 24 - 190), D(626), D(190), D(40)); close = Btn("X", D(1080 - 44), D(8), D(36), D(32)); close.FlatAppearance.BorderSize = 0; close.AccessibleName = "Close"; close.Click += delegate { Close(); };
    go.Click += delegate { if (error != null) { error = null; Begin(); } else if (done) { try { App.Launch(); } catch (Exception e) { error = e.Message; Invalidate(); return; } Close(); } else { skip += Math.Max(0, loop * 1000L / fps - Now); go.Visible = false; } };
    AcceptButton = go; MouseDown += delegate(object o, MouseEventArgs e) { if (e.Button == MouseButtons.Left) { ReleaseCapture(); SendMessage(Handle, 0xA1, (IntPtr)2, IntPtr.Zero); } };
    bool anim = true; SystemParametersInfo(0x1042, 0, ref anim, 0); if (!anim && App.Shots == null) { skip = loop * 1000L / fps; go.Visible = false; }
    System.Windows.Forms.Timer t = new System.Windows.Forms.Timer { Interval = 25 }; t.Tick += delegate { Tick(); }; Shown += delegate { t.Start(); Begin(); Activate(); };
    FormClosing += delegate { stop = true; DateTime u = DateTime.Now.AddSeconds(4); while (busy && DateTime.Now < u) Thread.Sleep(30); };
  }
  int D(float v) { return (int)Math.Round(v * s); } long Now { get { return clock.ElapsedMilliseconds + skip; } }
  Button Btn(string t, int x, int y, int w, int h) { Button b = new Button { Text = t, Bounds = new Rectangle(x, y, w, h), FlatStyle = FlatStyle.Flat, BackColor = Color.Black, ForeColor = Color.FromArgb(236, 240, 238), Font = new Font("Consolas", 15 * s, FontStyle.Bold, GraphicsUnit.Pixel), Cursor = Cursors.Hand }; b.FlatAppearance.BorderColor = Color.FromArgb(120, 226, 232); b.FlatAppearance.MouseOverBackColor = Color.FromArgb(18, 58, 62); Controls.Add(b); return b; }
  void Begin() {
    busy = true; done = false; part = 0; Thread t = new Thread(delegate() {
      try { new Setup().Run(delegate(double p, string l) { part = p; line = l; }, delegate { return stop; }); if (!stop) done = true; } catch (Exception e) { error = e.Message; } busy = false;
    }); t.IsBackground = true; t.Start();
  }
  void Tick() {
    int k = (int)(Now * fps / 1000); if (k >= frames) k = loop + (k - loop) % (frames - loop);
    if (k != shown) { Draw(k); shown = k; }
    string want = error != null ? "Try again" : done ? "Launch" : "Skip intro"; if (go.Text != want) { go.Text = want; if (want == "Launch") { go.BackColor = Color.FromArgb(120, 226, 232); go.ForeColor = Color.Black; go.FlatAppearance.MouseOverBackColor = Color.White; go.Focus(); } else { go.BackColor = Color.Black; go.ForeColor = Color.White; } }
    bool show = error != null || done || Now < loop * 1000L / fps; if (go.Visible != show) go.Visible = show;
    Invalidate(new Rectangle(0, 0, ClientSize.Width, D(612))); Invalidate(new Rectangle(0, D(612), go.Left - 4, ClientSize.Height - D(612)));
    if (App.Shots != null) Shoot(k);
  }
  void Draw(int f) { // repaint only the characters that changed
    int n = cols * rows, a = 24 + f * n * 2, p = shown < 0 ? -1 : 24 + shown * n * 2, w = cols * GW;
    for (int i = 0; i < n; i++) {
      byte c = film[a + i], b = film[a + n + i]; if (p >= 0 && film[p + i] == c && film[p + n + i] == b) continue;
      int g0 = c * GW * GH, o = (i / cols) * GH * w + (i % cols) * GW, R = b == 255 ? 120 : b * 226 / 240, G = b == 255 ? 226 : b * 232 / 240, B = b == 255 ? 232 : b * 230 / 240;
      for (int y = 0; y < GH; y++) for (int x = 0; x < GW; x++) { int v = glyphs[g0 + y * GW + x]; px[o + y * w + x] = unchecked((int)0xFF000000) | (R * v / 255 << 16) | (G * v / 255 << 8) | (B * v / 255); }
    }
  }
  protected override void OnPaint(PaintEventArgs e) {
    Graphics g = e.Graphics; g.InterpolationMode = InterpolationMode.HighQualityBilinear; g.PixelOffsetMode = PixelOffsetMode.Half; g.DrawImage(canvas, new Rectangle(0, D(16), D(1080), D(594)));
    double p = Math.Max(0, Math.Min(1, part)); int N = 58, on = (int)(p * N + 1e-6); g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
    using (Brush dim = new SolidBrush(Color.FromArgb(150, 162, 160))) using (Brush hot = new SolidBrush(Color.FromArgb(120, 226, 232))) using (Brush bad = new SolidBrush(Color.FromArgb(255, 130, 120))) {
      StringFormat f = StringFormat.GenericTypographic; float x = D(24), y = D(626), cw = g.MeasureString("##########", mono, 9999, f).Width / 10;
      if (error != null) { g.DrawString("> " + error, small, bad, new RectangleF(x, y, D(800), D(54))); return; }
      g.DrawString("[", mono, dim, x, y, f); g.DrawString(new string('#', on), mono, hot, x + cw, y, f); g.DrawString(new string('.', N - on), mono, dim, x + cw * (1 + on), y, f); g.DrawString("] " + (int)(p * 100) + "%", mono, dim, x + cw * (1 + N), y, f);
      string l = done ? "installed. your data is saved on this PC" : line; if (l.Length > 88) l = l.Substring(0, 85) + "..."; g.DrawString("> " + l + (Now / 500 % 2 == 0 ? "_" : ""), small, dim, x, y + D(28), f);
    }
  }
  void Shoot(int k) { // used by the automated check on GitHub
    foreach (int at in new[] { 40, 104, 142, 185 }) if (Now * fps / 1000 >= at && !shots.Contains(at)) { shots.Add(at); Rectangle r = Bounds; using (Bitmap b = new Bitmap(r.Width, r.Height)) { using (Graphics g = Graphics.FromImage(b)) g.CopyFromScreen(r.Location, Point.Empty, r.Size); b.Save(Path.Combine(App.Shots, "setup-" + at + ".png")); } }
    if (shots.Count == 4 && (done || error != null)) { File.WriteAllText(Path.Combine(App.Shots, "result.txt"), error ?? "installed"); Close(); }
  }
}
