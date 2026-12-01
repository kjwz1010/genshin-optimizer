using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace GenshinOptimizerPortable
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            bool openBrowser = true;
            foreach (string arg in args)
            {
                if (arg == "--no-open") openBrowser = false;
            }
            Application.Run(new LauncherForm(openBrowser));
        }
    }

    internal sealed class LauncherForm : Form
    {
        private readonly string root;
        private readonly HttpServer server;
        private readonly string url;

        public LauncherForm(bool openBrowser)
        {
            Text = "Genshin Optimizer 便携版";
            Width = 520;
            Height = 210;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = true;
            StartPosition = FormStartPosition.CenterScreen;
            Font = new Font("Microsoft YaHei UI", 9F);

            root = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app");
            if (!Directory.Exists(root))
            {
                MessageBox.Show(
                    "找不到 app 目录。请保持 GenshinOptimizer.exe 与 app 文件夹在同一目录。",
                    "Genshin Optimizer",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                Environment.Exit(1);
                return;
            }

            int port = HttpServer.FindFreePort(4200, 4300);
            server = new HttpServer(root, port);
            server.Start();
            url = "http://127.0.0.1:" + port + "/";

            Label title = new Label();
            title.Text = "Genshin Optimizer 便携版";
            title.Font = new Font(Font.FontFamily, 12F, FontStyle.Bold);
            title.AutoSize = true;
            title.Location = new Point(18, 18);
            Controls.Add(title);

            TextBox address = new TextBox();
            address.Text = url;
            address.ReadOnly = true;
            address.Width = 460;
            address.Location = new Point(20, 52);
            Controls.Add(address);

            Label hint = new Label();
            hint.Text = "点击「打开浏览器」打开页面；关闭此窗口会停止本地服务。";
            hint.AutoSize = true;
            hint.Location = new Point(20, 78);
            Controls.Add(hint);

            Button open = new Button();
            open.Text = "打开浏览器";
            open.Width = 110;
            open.Location = new Point(20, 118);
            open.Click += delegate { OpenBrowser(url); };
            Controls.Add(open);

            Button exit = new Button();
            exit.Text = "退出";
            exit.Width = 110;
            exit.Location = new Point(145, 118);
            exit.Click += delegate { Close(); };
            Controls.Add(exit);

            if (openBrowser) Shown += delegate { OpenBrowser(url); };
            FormClosing += delegate { server.Stop(); };
        }

        private static readonly string[] BrowserCandidates = new string[]
        {
            @"%ProgramFiles%\Google\Chrome\Application\chrome.exe",
            @"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe",
            @"%LocalAppData%\Google\Chrome\Application\chrome.exe",
            @"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe",
            @"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe",
            @"%ProgramFiles%\Mozilla Firefox\firefox.exe",
            @"%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe",
        };

        private static void OpenBrowser(string target)
        {
            try
            {
                Process.Start(new ProcessStartInfo(target) { UseShellExecute = true });
                return;
            }
            catch
            {
            }

            foreach (string candidate in BrowserCandidates)
            {
                string exe = Environment.ExpandEnvironmentVariables(candidate);
                if (!File.Exists(exe)) continue;
                try
                {
                    Process.Start(new ProcessStartInfo(exe, "\"" + target + "\"") { UseShellExecute = false });
                    return;
                }
                catch
                {
                }
            }

            try
            {
                Process.Start(new ProcessStartInfo("explorer.exe", target) { UseShellExecute = false });
                return;
            }
            catch
            {
            }

            MessageBox.Show(
                "没能自动打开浏览器。\n\n请手动复制上面的地址，粘贴到任意浏览器中打开；\n在此提示框上按 Ctrl+C 也可复制全文。",
                "Genshin Optimizer",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning
            );
        }
    }

    internal sealed class HttpServer
    {
        private readonly string root;
        private readonly string rootPrefix;
        private readonly int port;
        private TcpListener listener;
        private volatile bool running;

        public HttpServer(string root, int port)
        {
            this.root = Path.GetFullPath(root);
            this.rootPrefix = this.root.TrimEnd('\\') + "\\";
            this.port = port;
        }

        public static int FindFreePort(int start, int end)
        {
            for (int p = start; p <= end; p++)
            {
                try
                {
                    TcpListener probe = new TcpListener(IPAddress.Loopback, p);
                    probe.Start();
                    probe.Stop();
                    return p;
                }
                catch
                {
                }
            }
            throw new InvalidOperationException("没有可用的本地端口。");
        }

        public void Start()
        {
            listener = new TcpListener(IPAddress.Loopback, port);
            listener.Start();
            running = true;
            Thread thread = new Thread(Loop);
            thread.IsBackground = true;
            thread.Start();
        }

        public void Stop()
        {
            running = false;
            try
            {
                if (listener != null) listener.Stop();
            }
            catch
            {
            }
        }

        private void Loop()
        {
            while (running)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(new WaitCallback(Handle), client);
                }
                catch
                {
                    if (!running) return;
                }
            }
        }

        private void Handle(object state)
        {
            using (TcpClient client = (TcpClient)state)
            {
                try
                {
                    client.ReceiveTimeout = 10000;
                    client.SendTimeout = 10000;
                    NetworkStream stream = client.GetStream();
                    string requestLine = ReadLine(stream);
                    if (requestLine == null) return;

                    while (true)
                    {
                        string header = ReadLine(stream);
                        if (header == null || header.Length == 0) break;
                    }

                    string[] parts = requestLine.Split(' ');
                    string method = parts.Length > 0 ? parts[0].ToUpperInvariant() : "GET";
                    string rawPath = parts.Length > 1 ? parts[1] : "/";
                    int query = rawPath.IndexOf('?');
                    if (query >= 0) rawPath = rawPath.Substring(0, query);

                    string path;
                    try
                    {
                        path = Uri.UnescapeDataString(rawPath);
                    }
                    catch
                    {
                        path = rawPath;
                    }

                    string relative = path.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                    string full = Path.GetFullPath(Path.Combine(root, relative));
                    if (
                        !full.Equals(root, StringComparison.OrdinalIgnoreCase)
                        && !full.StartsWith(rootPrefix, StringComparison.OrdinalIgnoreCase)
                    )
                    {
                        WriteText(stream, 403, "Forbidden", method == "HEAD");
                        return;
                    }

                    if (Directory.Exists(full))
                        full = Path.Combine(full, "index.html");
                    if (!File.Exists(full) && Path.GetExtension(full) == "")
                        full = Path.Combine(root, "index.html");
                    if (!File.Exists(full))
                    {
                        WriteText(stream, 404, "Not found", method == "HEAD");
                        return;
                    }

                    byte[] body = File.ReadAllBytes(full);
                    Write(stream, full, body, method == "HEAD");
                }
                catch
                {
                }
                finally
                {
                    try
                    {
                        client.Close();
                    }
                    catch
                    {
                    }
                }
            }
        }

        private static string ReadLine(NetworkStream stream)
        {
            using (MemoryStream buffer = new MemoryStream())
            {
                while (true)
                {
                    int value = stream.ReadByte();
                    if (value < 0)
                        return buffer.Length == 0 ? null : Encoding.UTF8.GetString(buffer.ToArray());
                    if (value == '\n')
                    {
                        byte[] bytes = buffer.ToArray();
                        int length = bytes.Length;
                        if (length > 0 && bytes[length - 1] == '\r') length--;
                        return Encoding.UTF8.GetString(bytes, 0, length);
                    }
                    if (buffer.Length > 16384) return null;
                    buffer.WriteByte((byte)value);
                }
            }
        }

        private static void WriteText(NetworkStream stream, int status, string text, bool head)
        {
            byte[] body = Encoding.UTF8.GetBytes(text);
            WriteRaw(stream, status, "text/plain; charset=utf-8", body, head, false);
        }

        private static void Write(NetworkStream stream, string fullPath, byte[] body, bool head)
        {
            WriteRaw(stream, 200, GetMime(fullPath), body, head, IsHtml(fullPath));
        }

        private static void WriteRaw(
            NetworkStream stream,
            int status,
            string mime,
            byte[] body,
            bool head,
            bool noCache
        )
        {
            string reason = status == 200 ? "OK" : status == 403 ? "Forbidden" : "Not Found";
            StringBuilder headers = new StringBuilder();
            headers.Append("HTTP/1.1 ").Append(status).Append(' ').Append(reason).Append("\r\n");
            headers.Append("Content-Type: ").Append(mime).Append("\r\n");
            headers.Append("Content-Length: ").Append(body.Length).Append("\r\n");
            headers.Append("X-Content-Type-Options: nosniff\r\n");
            headers.Append("Connection: close\r\n");
            headers.Append(
                noCache
                    ? "Cache-Control: no-cache\r\n"
                    : "Cache-Control: public, max-age=3600\r\n"
            );
            headers.Append("\r\n");
            byte[] headerBytes = Encoding.ASCII.GetBytes(headers.ToString());
            stream.Write(headerBytes, 0, headerBytes.Length);
            if (!head) stream.Write(body, 0, body.Length);
            stream.Flush();
        }

        private static bool IsHtml(string path)
        {
            return Path.GetExtension(path).ToLowerInvariant() == ".html";
        }

        private static string GetMime(string path)
        {
            switch (Path.GetExtension(path).ToLowerInvariant())
            {
                case ".html":
                    return "text/html; charset=utf-8";
                case ".js":
                case ".mjs":
                    return "text/javascript; charset=utf-8";
                case ".css":
                    return "text/css; charset=utf-8";
                case ".json":
                case ".webmanifest":
                    return "application/json; charset=utf-8";
                case ".png":
                    return "image/png";
                case ".jpg":
                case ".jpeg":
                    return "image/jpeg";
                case ".webp":
                    return "image/webp";
                case ".gif":
                    return "image/gif";
                case ".svg":
                    return "image/svg+xml";
                case ".ico":
                    return "image/x-icon";
                case ".woff":
                    return "font/woff";
                case ".woff2":
                    return "font/woff2";
                case ".ttf":
                    return "font/ttf";
                case ".otf":
                    return "font/otf";
                case ".eot":
                    return "application/vnd.ms-fontobject";
                case ".wasm":
                    return "application/wasm";
                case ".map":
                    return "application/json; charset=utf-8";
                case ".txt":
                    return "text/plain; charset=utf-8";
                case ".xml":
                    return "application/xml";
                case ".mp3":
                    return "audio/mpeg";
                case ".mp4":
                    return "video/mp4";
                case ".webm":
                    return "video/webm";
                default:
                    return "application/octet-stream";
            }
        }
    }
}
