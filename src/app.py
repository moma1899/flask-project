import os
import sys
import time
import math
import random
import secrets
import string
import platform
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Track start time for uptime calculation
START_TIME = time.time()

# Mock logs database
SYSTEM_LOGS = [
    "System initialized successfully.",
    "Aether Core engine online.",
    "Security firewalls loaded.",
    "Port 1919 binding completed.",
]

def get_system_telemetry():
    """Generates server diagnostic info using standard libraries for 100% stability."""
    uptime_seconds = int(time.time() - START_TIME)
    hours, remainder = divmod(uptime_seconds, 3600)
    minutes, seconds = divmod(remainder, 60)
    uptime_str = f"{hours:02d}:{minutes:02d}:{seconds:02d}"
    
    # Simulate CPU & RAM fluctuations gracefully
    # Seeded from time to make it dynamic but cohesive
    t = time.time()
    cpu_usage = round(15.5 + 8.0 * math.sin(t / 10.0) + random.uniform(-2, 2), 1)
    cpu_usage = max(1.0, min(99.0, cpu_usage))
    
    ram_usage = round(42.1 + 3.0 * math.cos(t / 25.0) + random.uniform(-0.5, 0.5), 1)
    ram_usage = max(10.0, min(95.0, ram_usage))
    
    active_sessions = max(1, int(3 + 2 * math.sin(t / 60.0) + random.randint(-1, 1)))

    return {
        "status": "online",
        "uptime": uptime_str,
        "cpu": cpu_usage,
        "ram": ram_usage,
        "sessions": active_sessions,
        "os": f"{platform.system()} {platform.release()}",
        "python_version": sys.version.split()[0],
        "pid": os.getpid()
    }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/feature1')
def feature1():
    return render_template('feature1.html')

@app.route('/feature2')
def feature2():
    return render_template('feature2.html')

@app.route('/api/stats')
def stats():
    return jsonify(get_system_telemetry())

@app.route('/api/generate-token', methods=['POST'])
def generate_token():
    data = request.get_json() or {}
    length = min(max(int(data.get('length', 16)), 8), 128)
    use_upper = data.get('upper', True)
    use_lower = data.get('lower', True)
    use_digits = data.get('digits', True)
    use_special = data.get('special', True)

    char_pool = ""
    if use_upper:
        char_pool += string.ascii_uppercase
    if use_lower:
        char_pool += string.ascii_lowercase
    if use_digits:
        char_pool += string.digits
    if use_special:
        char_pool += "!@#$%^&*()_+-=[]{}|;:,.<>?"

    if not char_pool:
        char_pool = string.ascii_letters + string.digits

    token = "".join(secrets.choice(char_pool) for _ in range(length))
    return jsonify({"token": token, "length": length})

@app.route('/api/terminal-command', methods=['POST'])
def terminal_command():
    data = request.get_json() or {}
    command = data.get('command', '').strip().lower()
    
    if not command:
        return jsonify({"output": ""})

    if command == 'help':
        output = (
            "Available commands:\n"
            "  help      - Show this menu\n"
            "  status    - Retrieve system health metrics\n"
            "  sysinfo   - Display core system architecture details\n"
            "  logs      - Display recent kernel/app log entries\n"
            "  ping      - Test connectivity with a simulated host\n"
            "  clear     - Clear terminal buffer\n"
        )
    elif command == 'status':
        telemetry = get_system_telemetry()
        output = (
            f"--- AETHER DIAGNOSTIC STATUS ---\n"
            f"Core Status : ONLINE\n"
            f"Uptime      : {telemetry['uptime']}\n"
            f"CPU Load    : {telemetry['cpu']}%\n"
            f"RAM Commit  : {telemetry['ram']}%\n"
            f"Sessions    : {telemetry['sessions']} active\n"
            f"PID Binding : {telemetry['pid']}\n"
        )
    elif command == 'sysinfo':
        telemetry = get_system_telemetry()
        output = (
            f"--- HARDWARE & PLATFORM ---\n"
            f"Host OS   : {telemetry['os']}\n"
            f"Python VM : v{telemetry['python_version']}\n"
            f"Directory : {os.getcwd()}\n"
            f"Port Bind : 1919\n"
        )
    elif command == 'logs':
        # Select some logs
        t = time.time()
        dynamic_logs = list(SYSTEM_LOGS)
        if int(t) % 2 == 0:
            dynamic_logs.append(f"[{time.strftime('%H:%M:%S')}] Info: Inbound API request processed successfully.")
        else:
            dynamic_logs.append(f"[{time.strftime('%H:%M:%S')}] Warning: Keep-alive ping latency fluctuating.")
        
        output = "\n".join(dynamic_logs)
    elif command.startswith('ping'):
        parts = command.split()
        host = parts[1] if len(parts) > 1 else "127.0.0.1"
        rtts = [round(random.uniform(5.0, 25.0), 2) for _ in range(3)]
        output = (
            f"PING {host} with 32 bytes of data:\n"
            f"Reply from {host}: time={rtts[0]}ms TTL=64\n"
            f"Reply from {host}: time={rtts[1]}ms TTL=64\n"
            f"Reply from {host}: time={rtts[2]}ms TTL=64\n"
            f"Ping statistics for {host}:\n"
            f"    Packets: Sent = 3, Received = 3, Lost = 0 (0% loss),\n"
            f"    Approximate round trip times: Min = {min(rtts)}ms, Max = {max(rtts)}ms, Avg = {round(sum(rtts)/3, 2)}ms"
        )
    else:
        output = f"bash: command not found: {command}. Type 'help' for command list."

    return jsonify({"output": output})

if __name__ == '__main__':
    print("--------------------------------------------------")
    print("  Starting Aether Flask Application on Port 1919  ")
    print("  Access at: http://127.0.0.1:1919/              ")
    print("--------------------------------------------------")
    app.run(host='0.0.0.0', port=1919, debug=True)
