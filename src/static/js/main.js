document.addEventListener('DOMContentLoaded', () => {
    // --------------------------------------------------
    // Live Clock Widget
    // --------------------------------------------------
    const clockElement = document.getElementById('live-clock');
    if (clockElement) {
        const updateClock = () => {
            const now = new Date();
            clockElement.textContent = now.toLocaleTimeString('en-US', { hour12: false });
        };
        updateClock();
        setInterval(updateClock, 1000);
    }

    // --------------------------------------------------
    // Workspace Tab Switching
    // --------------------------------------------------
    const tabButtons = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.panel');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');

            tabButtons.forEach(btn => btn.classList.remove('active'));
            panels.forEach(panel => panel.classList.remove('active'));

            button.classList.add('active');
            const activePanel = document.getElementById(`${targetTab}-panel`);
            if (activePanel) {
                activePanel.classList.add('active');
            }

            // Autofocus terminal if selected
            if (targetTab === 'terminal') {
                const termInput = document.getElementById('terminal-input');
                if (termInput) termInput.focus();
            }
        });
    });

    // --------------------------------------------------
    // Live System Telemetry Polling
    // --------------------------------------------------
    const statCpu = document.getElementById('stat-cpu');
    const statRam = document.getElementById('stat-ram');
    const statSessions = document.getElementById('stat-sessions');
    const statUptime = document.getElementById('stat-uptime');
    const progressCpu = document.getElementById('progress-cpu');
    const progressRam = document.getElementById('progress-ram');

    // Spec Panel items
    const specOs = document.getElementById('spec-os');
    const specPython = document.getElementById('spec-python');
    const specPid = document.getElementById('spec-pid');

    const pollStats = async () => {
        try {
            const response = await fetch('/api/stats');
            if (!response.ok) throw new Error('Network error');
            const data = await response.json();

            // Update stats
            if (statCpu) statCpu.textContent = `${data.cpu}%`;
            if (statRam) statRam.textContent = `${data.ram}%`;
            if (statSessions) statSessions.textContent = data.sessions;
            if (statUptime) statUptime.textContent = data.uptime;

            // Update progress bars
            if (progressCpu) progressCpu.style.width = `${data.cpu}%`;
            if (progressRam) progressRam.style.width = `${data.ram}%`;

            // Update Specifications panel if empty/initial
            if (specOs && !specOs.textContent) specOs.textContent = data.os;
            if (specPython && !specPython.textContent) specPython.textContent = `v${data.python_version}`;
            if (specPid && !specPid.textContent) specPid.textContent = data.pid;

        } catch (error) {
            console.error('Failed to poll server diagnostics:', error);
        }
    };

    pollStats(); // Initial call
    setInterval(pollStats, 3000); // Polling every 3 seconds

    // --------------------------------------------------
    // Cryptographic Token Generator
    // --------------------------------------------------
    const lenSlider = document.getElementById('token-length');
    const lenValue = document.getElementById('slider-value');
    const genButton = document.getElementById('btn-generate');
    const placeholderText = document.getElementById('result-placeholder');
    const resultTokenBox = document.getElementById('result-token-box');
    const tokenDisplay = document.getElementById('token-display');
    const copyButton = document.getElementById('btn-copy');

    if (lenSlider && lenValue) {
        lenSlider.addEventListener('input', () => {
            lenValue.textContent = lenSlider.value;
        });
    }

    if (genButton) {
        genButton.addEventListener('click', async () => {
            const length = parseInt(lenSlider.value);
            const upper = document.getElementById('chk-upper').checked;
            const lower = document.getElementById('chk-lower').checked;
            const digits = document.getElementById('chk-digits').checked;
            const special = document.getElementById('chk-special').checked;

            try {
                genButton.textContent = 'Generating...';
                genButton.disabled = true;

                const response = await fetch('/api/generate-token', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ length, upper, lower, digits, special })
                });

                if (!response.ok) throw new Error('Token generation failed');
                const data = await response.json();

                if (placeholderText) placeholderText.style.display = 'none';
                if (resultTokenBox) resultTokenBox.style.display = 'flex';
                if (tokenDisplay) tokenDisplay.textContent = data.token;

            } catch (error) {
                console.error(error);
                showToast('Failed to generate token. Please try again.', true);
            } finally {
                genButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg> Generate Token`;
                genButton.disabled = false;
            }
        });
    }

    if (copyButton && tokenDisplay) {
        copyButton.addEventListener('click', () => {
            const token = tokenDisplay.textContent;
            if (!token) return;

            navigator.clipboard.writeText(token).then(() => {
                showToast('Token copied to clipboard successfully!');
                
                // Visual button feedback
                const origContent = copyButton.innerHTML;
                copyButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> Copied!`;
                copyButton.style.borderColor = 'var(--success)';
                copyButton.style.color = 'var(--success)';

                setTimeout(() => {
                    copyButton.innerHTML = origContent;
                    copyButton.style.borderColor = '';
                    copyButton.style.color = '';
                }, 2000);
            }).catch(err => {
                console.error('Could not copy text: ', err);
                showToast('Failed to copy token.', true);
            });
        });
    }

    // --------------------------------------------------
    // Interactive Terminal Emulator
    // --------------------------------------------------
    const terminalBody = document.getElementById('terminal-body');
    const terminalInput = document.getElementById('terminal-input');

    if (terminalInput && terminalBody) {
        // Keep focus on input if clicking anywhere inside terminal body
        const terminalWrapper = document.querySelector('.terminal-wrapper');
        if (terminalWrapper) {
            terminalWrapper.addEventListener('click', () => {
                terminalInput.focus();
            });
        }

        terminalInput.addEventListener('keydown', async (e) => {
            if (e.key === 'Enter') {
                const cmdText = terminalInput.value.trim();
                terminalInput.value = '';

                if (!cmdText) return;

                // 1. Output the user's input line
                appendTerminalLine(`aether-user@diag:~$ ${cmdText}`, 'terminal-line');

                // 2. Handle 'clear' locally
                if (cmdText.toLowerCase() === 'clear') {
                    // Clear all outputs except welcome messages
                    const lines = terminalBody.querySelectorAll('.terminal-line, .terminal-output');
                    lines.forEach(line => line.remove());
                    return;
                }

                // 3. Request command execution from API
                try {
                    const response = await fetch('/api/terminal-command', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ command: cmdText })
                    });

                    if (!response.ok) throw new Error('Command failed');
                    const data = await response.json();

                    // 4. Output response
                    appendTerminalLine(data.output, 'terminal-output');
                } catch (error) {
                    appendTerminalLine(`system error: failed to communicate with diagnostics subsystem`, 'terminal-output error-text');
                }
            }
        });
    }

    function appendTerminalLine(text, className) {
        if (!terminalBody || !terminalInput) return;

        const line = document.createElement('div');
        line.className = className;
        line.textContent = text;
        
        // Insert before the input row
        const inputRow = terminalBody.querySelector('.terminal-input-row');
        if (inputRow) {
            terminalBody.insertBefore(line, inputRow);
        } else {
            terminalBody.appendChild(line);
        }

        // Scroll terminal to bottom
        terminalBody.scrollTop = terminalBody.scrollHeight;
    }

    // --------------------------------------------------
    // Toast Notification System
    // --------------------------------------------------
    const toast = document.getElementById('toast-notification');
    const toastText = document.getElementById('toast-text');
    const toastIcon = document.getElementById('toast-icon');

    function showToast(message, isError = false) {
        if (!toast || !toastText) return;

        toastText.textContent = message;
        
        if (isError) {
            toast.style.borderColor = 'var(--error)';
            if (toastIcon) {
                toastIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`;
                toastIcon.style.color = 'var(--error)';
            }
        } else {
            toast.style.borderColor = 'var(--primary)';
            if (toastIcon) {
                toastIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
                toastIcon.style.color = 'var(--success)';
            }
        }

        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
});
