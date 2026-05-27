import os
import sys
import pytest

# Adjust system path to import from src directory
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../src')))

from app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_index_route(client):
    """Verify that the home page renders with correct title and is active."""
    response = client.get('/')
    assert response.status_code == 200
    assert b'Aether Control Panel' in response.data

def test_stats_api(client):
    """Verify that the telemetry endpoint is healthy and returns system stats."""
    response = client.get('/api/stats')
    assert response.status_code == 200
    
    data = response.get_json()
    assert data['status'] == 'online'
    assert 'cpu' in data
    assert 'ram' in data
    assert 'uptime' in data
    assert 'sessions' in data

def test_generate_token_api(client):
    """Verify that the secure cryptographic generator creates requested length."""
    payload = {
        "length": 32,
        "upper": True,
        "lower": True,
        "digits": True,
        "special": True
    }
    response = client.post('/api/generate-token', json=payload)
    assert response.status_code == 200
    
    data = response.get_json()
    assert len(data['token']) == 32
    assert data['length'] == 32

def test_terminal_command_help(client):
    """Verify that terminal emulator accepts 'help' command."""
    payload = {"command": "help"}
    response = client.post('/api/terminal-command', json=payload)
    assert response.status_code == 200
    
    data = response.get_json()
    assert "Available commands" in data['output']

def test_terminal_command_unknown(client):
    """Verify that terminal emulator handles unrecognized commands gracefully."""
    payload = {"command": "unknown-system-test-command"}
    response = client.post('/api/terminal-command', json=payload)
    assert response.status_code == 200
    
    data = response.get_json()
    assert "command not found" in data['output']

def test_feature1_route(client):
    """Verify that /feature1 renders correctly with designated text."""
    response = client.get('/feature1')
    assert response.status_code == 200
    assert "早上要看股票".encode('utf-8') in response.data

def test_feature2_route(client):
    """Verify that /feature2 renders correctly with designated text."""
    response = client.get('/feature2')
    assert response.status_code == 200
    assert "要找下午上班的公司".encode('utf-8') in response.data
