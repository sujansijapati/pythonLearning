#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import uuid

class DashboardAPITester:
    def __init__(self, base_url="https://communityweb-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_health_endpoints(self):
        """Test health check endpoints"""
        print("\n🔍 Testing Health Endpoints...")
        
        self.run_test("API Root", "GET", "", 200)
        self.run_test("Health Check", "GET", "health", 200)

    def test_auth_signup(self):
        """Test user signup"""
        print("\n🔍 Testing User Signup...")
        
        # Generate unique test user
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "name": f"Test User {timestamp}",
            "email": f"test{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Signup",
            "POST",
            "auth/signup",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            self.test_user_email = test_user['email']
            self.test_user_password = test_user['password']
            return True
        return False

    def test_auth_login(self):
        """Test user login"""
        print("\n🔍 Testing User Login...")
        
        if not hasattr(self, 'test_user_email'):
            self.log_test("Login Test", False, "No test user created for login")
            return False
        
        login_data = {
            "email": self.test_user_email,
            "password": self.test_user_password
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_auth_me(self):
        """Test get current user"""
        print("\n🔍 Testing Get Current User...")
        
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_profile_endpoints(self):
        """Test profile management"""
        print("\n🔍 Testing Profile Endpoints...")
        
        # Test profile update
        profile_data = {
            "name": "Updated Test User",
            "bio": "This is a test bio for the dashboard app",
            "avatar": "https://example.com/avatar.jpg"
        }
        
        success, response = self.run_test(
            "Update Profile",
            "PUT",
            "profile",
            200,
            data=profile_data
        )
        return success

    def test_settings_endpoints(self):
        """Test settings management"""
        print("\n🔍 Testing Settings Endpoints...")
        
        settings_data = {
            "theme": "dark",
            "notifications_enabled": True,
            "email_notifications": False
        }
        
        success, response = self.run_test(
            "Update Settings",
            "PUT",
            "settings",
            200,
            data=settings_data
        )
        return success

    def test_activities_endpoints(self):
        """Test activities management"""
        print("\n🔍 Testing Activities Endpoints...")
        
        # Get activities
        success1, response1 = self.run_test(
            "Get Activities",
            "GET",
            "activities",
            200
        )
        
        # Create activity
        activity_data = {
            "type": "test",
            "title": "Test Activity",
            "description": "This is a test activity created by the test suite"
        }
        
        success2, response2 = self.run_test(
            "Create Activity",
            "POST",
            "activities",
            200,
            data=activity_data
        )
        
        return success1 and success2

    def test_notifications_endpoints(self):
        """Test notifications management"""
        print("\n🔍 Testing Notifications Endpoints...")
        
        # Get notifications
        success1, response1 = self.run_test(
            "Get Notifications",
            "GET",
            "notifications",
            200
        )
        
        # Mark all as read
        success2, response2 = self.run_test(
            "Mark All Notifications Read",
            "PUT",
            "notifications/read-all",
            200
        )
        
        return success1 and success2

    def test_stats_endpoint(self):
        """Test stats endpoint"""
        print("\n🔍 Testing Stats Endpoint...")
        
        success, response = self.run_test(
            "Get User Stats",
            "GET",
            "stats",
            200
        )
        
        if success and response:
            # Verify stats structure
            required_fields = ['total_activities', 'unread_notifications', 'days_active', 'profile_completion']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_test("Stats Structure", False, f"Missing fields: {missing_fields}")
                return False
            else:
                self.log_test("Stats Structure", True, "All required fields present")
        
        return success

    def test_ai_endpoints(self):
        """Test AI Assistant endpoints"""
        print("\n🔍 Testing AI Assistant Endpoints...")
        
        # Test AI text generation
        text_request = {
            "prompt": "Write a short hello world message",
            "type": "text"
        }
        
        success1, response1 = self.run_test(
            "AI Text Generation",
            "POST",
            "ai/chat",
            200,
            data=text_request
        )
        
        session_id = None
        if success1 and response1:
            # Extract session_id from response or generate one for next tests
            session_id = f"{self.user_id}-test-session"
        
        # Test AI code generation
        code_request = {
            "prompt": "Write a simple Python function to add two numbers",
            "type": "code",
            "session_id": session_id
        }
        
        success2, response2 = self.run_test(
            "AI Code Generation",
            "POST",
            "ai/chat",
            200,
            data=code_request
        )
        
        # Test AI image generation (this may take longer)
        print("⏳ Testing AI Image Generation (may take 30-60 seconds)...")
        image_request = {
            "prompt": "A simple red circle on white background",
            "type": "image",
            "session_id": session_id
        }
        
        # Use longer timeout for image generation
        url = f"{self.api_url}/ai/image"
        test_headers = {'Content-Type': 'application/json'}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            response = requests.post(url, json=image_request, headers=test_headers, timeout=90)
            success3 = response.status_code == 200
            details = f"Status: {response.status_code}"
            if not success3:
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
            self.log_test("AI Image Generation", success3, details)
        except Exception as e:
            self.log_test("AI Image Generation", False, f"Exception: {str(e)}")
            success3 = False
        
        # Test get AI sessions
        success4, response4 = self.run_test(
            "Get AI Sessions",
            "GET",
            "ai/sessions",
            200
        )
        
        # Test get chat history if we have a session
        success5 = True
        if session_id:
            success5, response5 = self.run_test(
                "Get Chat History",
                "GET",
                f"ai/history/{session_id}",
                200
            )
        
        return success1 and success2 and success3 and success4 and success5

    def test_unauthorized_access(self):
        """Test unauthorized access"""
        print("\n🔍 Testing Unauthorized Access...")
        
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Profile Access",
            "GET",
            "auth/me",
            401
        )
        
        # Restore token
        self.token = original_token
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Dashboard API Tests...")
        print(f"Testing against: {self.api_url}")
        
        # Test sequence
        tests = [
            self.test_health_endpoints,
            self.test_auth_signup,
            self.test_auth_login,
            self.test_auth_me,
            self.test_profile_endpoints,
            self.test_settings_endpoints,
            self.test_activities_endpoints,
            self.test_notifications_endpoints,
            self.test_stats_endpoint,
            self.test_ai_endpoints,
            self.test_unauthorized_access
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                print(f"❌ Test {test.__name__} failed with exception: {str(e)}")
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = DashboardAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'tests_run': tester.tests_run,
                'tests_passed': tester.tests_passed,
                'success_rate': (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())