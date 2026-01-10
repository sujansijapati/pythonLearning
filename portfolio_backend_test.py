#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import uuid

class PortfolioAPITester:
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
        
        success1, response1 = self.run_test("API Root", "GET", "", 200)
        success2, response2 = self.run_test("Health Check", "GET", "health", 200)
        
        # Verify API root response contains portfolio info
        if success1 and response1:
            if "Sujan Sijapati Portfolio API" in str(response1.get('message', '')):
                self.log_test("API Root Message", True, "Contains portfolio branding")
            else:
                self.log_test("API Root Message", False, f"Unexpected message: {response1}")
        
        return success1 and success2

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
        
        if success and 'token' in response and 'user' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            self.test_user_email = test_user['email']
            self.test_user_password = test_user['password']
            self.test_user_name = test_user['name']
            
            # Verify user data structure
            user_data = response['user']
            required_fields = ['id', 'name', 'email', 'created_at']
            missing_fields = [field for field in required_fields if field not in user_data]
            
            if missing_fields:
                self.log_test("Signup Response Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Signup Response Structure", True, "All required fields present")
            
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
        
        if success and 'token' in response and 'user' in response:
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
        
        if success and response:
            # Verify user data matches what we expect
            if response.get('email') == self.test_user_email:
                self.log_test("User Data Consistency", True, "Email matches")
            else:
                self.log_test("User Data Consistency", False, f"Email mismatch: {response.get('email')} vs {self.test_user_email}")
        
        return success

    def test_reviews_endpoints(self):
        """Test reviews functionality"""
        print("\n🔍 Testing Reviews Endpoints...")
        
        # Test get reviews stats (should work without auth)
        temp_token = self.token
        self.token = None
        success1, response1 = self.run_test(
            "Get Review Stats (No Auth)",
            "GET",
            "reviews/stats",
            200
        )
        self.token = temp_token
        
        if success1 and response1:
            required_fields = ['total', 'average', 'distribution']
            missing_fields = [field for field in required_fields if field not in response1]
            if missing_fields:
                self.log_test("Review Stats Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Review Stats Structure", True, "All required fields present")
        
        # Test get all reviews (should work without auth)
        self.token = None
        success2, response2 = self.run_test(
            "Get All Reviews (No Auth)",
            "GET",
            "reviews",
            200
        )
        self.token = temp_token
        
        # Test get my review (should require auth)
        success3, response3 = self.run_test(
            "Get My Review",
            "GET",
            "reviews/me",
            200
        )
        
        # Test create review
        review_data = {
            "rating": 5,
            "title": "Great portfolio website!",
            "content": "This is a test review for Sujan's portfolio. The website looks amazing and works perfectly."
        }
        
        success4, response4 = self.run_test(
            "Create Review",
            "POST",
            "reviews",
            200,
            data=review_data
        )
        
        if success4 and response4:
            self.review_id = response4.get('id')
            # Verify review data structure
            required_fields = ['id', 'user_id', 'user_name', 'rating', 'title', 'content', 'created_at']
            missing_fields = [field for field in required_fields if field not in response4]
            if missing_fields:
                self.log_test("Review Response Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Review Response Structure", True, "All required fields present")
        
        # Test update review
        updated_review_data = {
            "rating": 4,
            "title": "Updated: Great portfolio website!",
            "content": "Updated test review content. Still looks great!"
        }
        
        success5, response5 = self.run_test(
            "Update Review",
            "PUT",
            "reviews",
            200,
            data=updated_review_data
        )
        
        # Test duplicate review creation (should fail)
        success6, response6 = self.run_test(
            "Create Duplicate Review",
            "POST",
            "reviews",
            400,
            data=review_data
        )
        
        return success1 and success2 and success3 and success4 and success5 and success6

    def test_contact_endpoint(self):
        """Test contact form submission"""
        print("\n🔍 Testing Contact Endpoint...")
        
        contact_data = {
            "name": "Test Contact User",
            "email": "testcontact@example.com",
            "subject": "Test Contact Message",
            "message": "This is a test message sent through the contact form to test the API functionality."
        }
        
        # Test contact submission (should work without auth)
        temp_token = self.token
        self.token = None
        success, response = self.run_test(
            "Submit Contact Message",
            "POST",
            "contact",
            200,
            data=contact_data
        )
        self.token = temp_token
        
        if success and response:
            # Verify contact response structure
            required_fields = ['id', 'name', 'email', 'subject', 'message', 'created_at', 'read']
            missing_fields = [field for field in required_fields if field not in response]
            if missing_fields:
                self.log_test("Contact Response Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Contact Response Structure", True, "All required fields present")
        
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        print("\n🔍 Testing Unauthorized Access...")
        
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        # Test protected endpoints without auth
        tests = [
            ("Unauthorized Get Me", "GET", "auth/me", 403, None),
            ("Unauthorized Create Review", "POST", "reviews", 403, {"rating": 5, "title": "Test", "content": "Test content"}),
            ("Unauthorized Update Review", "PUT", "reviews", 403, {"rating": 5, "title": "Test", "content": "Test content"}),
            ("Unauthorized Delete Review", "DELETE", "reviews", 403, None),
            ("Unauthorized Get My Review", "GET", "reviews/me", 403, None)
        ]
        
        all_success = True
        for test_name, method, endpoint, expected_status, data in tests:
            success, _ = self.run_test(test_name, method, endpoint, expected_status, data)
            all_success = all_success and success
        
        # Restore token
        self.token = original_token
        return all_success

    def test_input_validation(self):
        """Test input validation"""
        print("\n🔍 Testing Input Validation...")
        
        # Test invalid signup data
        invalid_signup_tests = [
            ("Short Password", {"name": "Test", "email": "test@example.com", "password": "123"}),
            ("Invalid Email", {"name": "Test", "email": "invalid-email", "password": "TestPass123!"}),
            ("Missing Name", {"email": "test@example.com", "password": "TestPass123!"}),
            ("Empty Name", {"name": "", "email": "test@example.com", "password": "TestPass123!"})
        ]
        
        all_success = True
        for test_name, data in invalid_signup_tests:
            success, _ = self.run_test(f"Invalid Signup - {test_name}", "POST", "auth/signup", 422, data)
            all_success = all_success and success
        
        # Test invalid review data (need to be authenticated)
        invalid_review_tests = [
            ("Invalid Rating High", {"rating": 6, "title": "Test", "content": "Test content"}),
            ("Invalid Rating Low", {"rating": 0, "title": "Test", "content": "Test content"}),
            ("Short Title", {"rating": 5, "title": "Hi", "content": "Test content"}),
            ("Short Content", {"rating": 5, "title": "Test Title", "content": "Short"}),
            ("Missing Title", {"rating": 5, "content": "Test content"}),
            ("Missing Content", {"rating": 5, "title": "Test Title"})
        ]
        
        for test_name, data in invalid_review_tests:
            success, _ = self.run_test(f"Invalid Review - {test_name}", "POST", "reviews", 422, data)
            all_success = all_success and success
        
        return all_success

    def cleanup_test_data(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        # Delete test review if it exists and we have a token
        if hasattr(self, 'review_id') and self.token:
            success, _ = self.run_test(
                "Delete Test Review",
                "DELETE",
                "reviews",
                200
            )
        else:
            print("⏭️  Skipping cleanup - no review to delete or no auth token")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Portfolio API Tests...")
        print(f"Testing against: {self.api_url}")
        
        # Test sequence
        tests = [
            self.test_health_endpoints,
            self.test_auth_signup,
            self.test_auth_login,
            self.test_auth_me,
            self.test_reviews_endpoints,
            self.test_contact_endpoint,
            self.test_unauthorized_access,
            self.test_input_validation,
            self.cleanup_test_data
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
        
        return self.tests_passed, self.tests_run

def main():
    tester = PortfolioAPITester()
    tests_passed, tests_run = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/portfolio_backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'tests_run': tests_run,
                'tests_passed': tests_passed,
                'success_rate': (tests_passed/tests_run*100) if tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if tests_passed == tests_run else 1

if __name__ == "__main__":
    sys.exit(main())