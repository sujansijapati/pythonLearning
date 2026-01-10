"""
Social Media Platform API Tests
Tests for: Auth, Users, Posts, Comments, Friends, Messages, AI, Contact
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "codecraftsujan@gmail.com"
ADMIN_PASSWORD = "alima@$2526"
TEST_USER_EMAIL = f"test_user_{uuid.uuid4().hex[:8]}@test.com"
TEST_USER_PASSWORD = "testpass123"
TEST_USER_NAME = "Test User"


class TestHealth:
    """Health check endpoint tests"""
    
    def test_health_endpoint(self):
        """Test health endpoint returns healthy status"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        print("✓ Health endpoint working")


class TestAuthSignup:
    """User signup tests"""
    
    def test_signup_new_user(self):
        """Test creating a new user account"""
        unique_email = f"test_signup_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Test Signup User",
            "email": unique_email,
            "password": "testpass123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == unique_email
        assert data["user"]["name"] == "Test Signup User"
        print(f"✓ Signup successful for {unique_email}")
        return data["token"]
    
    def test_signup_duplicate_email(self):
        """Test signup with existing email fails"""
        # First signup
        unique_email = f"test_dup_{uuid.uuid4().hex[:8]}@test.com"
        requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "First User",
            "email": unique_email,
            "password": "testpass123"
        })
        # Second signup with same email
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Second User",
            "email": unique_email,
            "password": "testpass123"
        })
        assert response.status_code == 400
        print("✓ Duplicate email signup correctly rejected")
    
    def test_signup_invalid_email(self):
        """Test signup with invalid email format"""
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Test User",
            "email": "invalid-email",
            "password": "testpass123"
        })
        assert response.status_code == 422
        print("✓ Invalid email format correctly rejected")
    
    def test_signup_short_password(self):
        """Test signup with password too short"""
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Test User",
            "email": f"test_{uuid.uuid4().hex[:8]}@test.com",
            "password": "123"
        })
        assert response.status_code == 422
        print("✓ Short password correctly rejected")


class TestAuthLogin:
    """User login tests"""
    
    def test_login_admin_success(self):
        """Test admin login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"
        print(f"✓ Admin login successful: {data['user']['name']}")
        return data["token"]
    
    def test_login_invalid_password(self):
        """Test login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid password correctly rejected")
    
    def test_login_nonexistent_user(self):
        """Test login with non-existent email"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@test.com",
            "password": "testpass123"
        })
        assert response.status_code == 401
        print("✓ Non-existent user login correctly rejected")


class TestAuthMe:
    """Auth me endpoint tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_get_me_authenticated(self, auth_token):
        """Test getting current user info"""
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == ADMIN_EMAIL
        print(f"✓ Get me endpoint working: {data['name']}")
    
    def test_get_me_unauthenticated(self):
        """Test getting current user without auth"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("✓ Unauthenticated access correctly rejected")


class TestPosts:
    """Post CRUD tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_create_post(self, auth_token):
        """Test creating a new post"""
        response = requests.post(f"{BASE_URL}/api/posts", 
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"content": f"Test post {uuid.uuid4().hex[:8]}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "content" in data
        assert "user_name" in data
        print(f"✓ Post created: {data['id']}")
        return data["id"]
    
    def test_get_posts(self, auth_token):
        """Test getting all posts"""
        response = requests.get(f"{BASE_URL}/api/posts",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} posts")
    
    def test_get_posts_friends_feed(self, auth_token):
        """Test getting friends-only feed"""
        response = requests.get(f"{BASE_URL}/api/posts?feed=friends",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} posts from friends feed")
    
    def test_like_post(self, auth_token):
        """Test liking a post"""
        # First create a post
        create_resp = requests.post(f"{BASE_URL}/api/posts",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"content": f"Post to like {uuid.uuid4().hex[:8]}"}
        )
        post_id = create_resp.json()["id"]
        
        # Like the post
        response = requests.post(f"{BASE_URL}/api/posts/{post_id}/like",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "likes" in data
        assert data["liked"] == True
        print(f"✓ Post liked successfully")
        
        # Unlike the post
        response = requests.post(f"{BASE_URL}/api/posts/{post_id}/like",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["liked"] == False
        print(f"✓ Post unliked successfully")
    
    def test_delete_post(self, auth_token):
        """Test deleting a post"""
        # First create a post
        create_resp = requests.post(f"{BASE_URL}/api/posts",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"content": f"Post to delete {uuid.uuid4().hex[:8]}"}
        )
        post_id = create_resp.json()["id"]
        
        # Delete the post
        response = requests.delete(f"{BASE_URL}/api/posts/{post_id}",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        print(f"✓ Post deleted successfully")
    
    def test_create_post_unauthenticated(self):
        """Test creating post without auth"""
        response = requests.post(f"{BASE_URL}/api/posts",
            json={"content": "Unauthorized post"}
        )
        assert response.status_code == 401
        print("✓ Unauthenticated post creation correctly rejected")


class TestComments:
    """Comment tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    @pytest.fixture
    def post_id(self, auth_token):
        """Create a post for comment tests"""
        response = requests.post(f"{BASE_URL}/api/posts",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"content": f"Post for comments {uuid.uuid4().hex[:8]}"}
        )
        return response.json()["id"]
    
    def test_create_comment(self, auth_token, post_id):
        """Test creating a comment on a post"""
        response = requests.post(f"{BASE_URL}/api/posts/{post_id}/comments",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"content": f"Test comment {uuid.uuid4().hex[:8]}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "content" in data
        assert "user_name" in data
        print(f"✓ Comment created: {data['id']}")
    
    def test_get_comments(self, auth_token, post_id):
        """Test getting comments for a post"""
        # First add a comment
        requests.post(f"{BASE_URL}/api/posts/{post_id}/comments",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"content": "Comment for get test"}
        )
        
        response = requests.get(f"{BASE_URL}/api/posts/{post_id}/comments")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} comments")


class TestUserSearch:
    """User search tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_search_users(self, auth_token):
        """Test searching for users"""
        response = requests.get(f"{BASE_URL}/api/users/search?q=test",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ User search returned {len(data)} results")
    
    def test_search_users_empty_query(self, auth_token):
        """Test searching with empty query"""
        response = requests.get(f"{BASE_URL}/api/users/search?q=",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200
        print("✓ Empty search query handled")


class TestUserProfile:
    """User profile tests"""
    
    @pytest.fixture
    def auth_token_and_user(self):
        """Get admin auth token and user info"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        data = response.json()
        return data["token"], data["user"]["id"]
    
    def test_get_user_profile(self, auth_token_and_user):
        """Test getting user profile"""
        token, user_id = auth_token_and_user
        response = requests.get(f"{BASE_URL}/api/users/{user_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "name" in data
        assert "email" in data
        assert "friendship_status" in data
        assert "post_count" in data
        assert "friend_count" in data
        print(f"✓ Got user profile: {data['name']}")
    
    def test_update_profile(self, auth_token_and_user):
        """Test updating user profile"""
        token, user_id = auth_token_and_user
        response = requests.put(f"{BASE_URL}/api/users/profile",
            headers={"Authorization": f"Bearer {token}"},
            json={"bio": f"Updated bio {uuid.uuid4().hex[:8]}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "bio" in data
        print(f"✓ Profile updated successfully")
    
    def test_get_user_posts(self, auth_token_and_user):
        """Test getting posts by user"""
        token, user_id = auth_token_and_user
        response = requests.get(f"{BASE_URL}/api/posts/user/{user_id}")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} posts for user")


class TestFriends:
    """Friend system tests"""
    
    @pytest.fixture
    def two_users(self):
        """Create two users for friend tests"""
        # Create first user
        user1_email = f"friend_test1_{uuid.uuid4().hex[:8]}@test.com"
        resp1 = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Friend Test User 1",
            "email": user1_email,
            "password": "testpass123"
        })
        user1_data = resp1.json()
        
        # Create second user
        user2_email = f"friend_test2_{uuid.uuid4().hex[:8]}@test.com"
        resp2 = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Friend Test User 2",
            "email": user2_email,
            "password": "testpass123"
        })
        user2_data = resp2.json()
        
        return {
            "user1": {"token": user1_data["token"], "id": user1_data["user"]["id"]},
            "user2": {"token": user2_data["token"], "id": user2_data["user"]["id"]}
        }
    
    def test_send_friend_request(self, two_users):
        """Test sending a friend request"""
        response = requests.post(
            f"{BASE_URL}/api/friends/request/{two_users['user2']['id']}",
            headers={"Authorization": f"Bearer {two_users['user1']['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print("✓ Friend request sent successfully")
    
    def test_get_friend_requests(self, two_users):
        """Test getting pending friend requests"""
        # Send request first
        requests.post(
            f"{BASE_URL}/api/friends/request/{two_users['user2']['id']}",
            headers={"Authorization": f"Bearer {two_users['user1']['token']}"}
        )
        
        # Get requests for user2
        response = requests.get(f"{BASE_URL}/api/friends/requests",
            headers={"Authorization": f"Bearer {two_users['user2']['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        print(f"✓ Got {len(data)} friend requests")
    
    def test_accept_friend_request(self, two_users):
        """Test accepting a friend request"""
        # Send request
        requests.post(
            f"{BASE_URL}/api/friends/request/{two_users['user2']['id']}",
            headers={"Authorization": f"Bearer {two_users['user1']['token']}"}
        )
        
        # Accept request
        response = requests.post(
            f"{BASE_URL}/api/friends/accept/{two_users['user1']['id']}",
            headers={"Authorization": f"Bearer {two_users['user2']['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print("✓ Friend request accepted successfully")
    
    def test_get_friends_list(self, two_users):
        """Test getting friends list"""
        # Send and accept request
        requests.post(
            f"{BASE_URL}/api/friends/request/{two_users['user2']['id']}",
            headers={"Authorization": f"Bearer {two_users['user1']['token']}"}
        )
        requests.post(
            f"{BASE_URL}/api/friends/accept/{two_users['user1']['id']}",
            headers={"Authorization": f"Bearer {two_users['user2']['token']}"}
        )
        
        # Get friends list
        response = requests.get(f"{BASE_URL}/api/friends",
            headers={"Authorization": f"Bearer {two_users['user1']['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        print(f"✓ Got {len(data)} friends")
    
    def test_cannot_add_self(self):
        """Test cannot send friend request to self"""
        # Create user
        email = f"self_friend_{uuid.uuid4().hex[:8]}@test.com"
        resp = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Self Friend Test",
            "email": email,
            "password": "testpass123"
        })
        data = resp.json()
        
        # Try to add self
        response = requests.post(
            f"{BASE_URL}/api/friends/request/{data['user']['id']}",
            headers={"Authorization": f"Bearer {data['token']}"}
        )
        assert response.status_code == 400
        print("✓ Cannot add self as friend correctly rejected")


class TestMessages:
    """Messaging tests"""
    
    @pytest.fixture
    def two_friends(self):
        """Create two users who are friends"""
        # Create first user
        user1_email = f"msg_test1_{uuid.uuid4().hex[:8]}@test.com"
        resp1 = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Message Test User 1",
            "email": user1_email,
            "password": "testpass123"
        })
        user1_data = resp1.json()
        
        # Create second user
        user2_email = f"msg_test2_{uuid.uuid4().hex[:8]}@test.com"
        resp2 = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Message Test User 2",
            "email": user2_email,
            "password": "testpass123"
        })
        user2_data = resp2.json()
        
        return {
            "user1": {"token": user1_data["token"], "id": user1_data["user"]["id"]},
            "user2": {"token": user2_data["token"], "id": user2_data["user"]["id"]}
        }
    
    def test_send_message(self, two_friends):
        """Test sending a message"""
        response = requests.post(f"{BASE_URL}/api/messages",
            headers={"Authorization": f"Bearer {two_friends['user1']['token']}"},
            json={
                "recipient_id": two_friends['user2']['id'],
                "content": f"Test message {uuid.uuid4().hex[:8]}"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "content" in data
        assert data["sender_id"] == two_friends['user1']['id']
        assert data["recipient_id"] == two_friends['user2']['id']
        print("✓ Message sent successfully")
    
    def test_get_messages(self, two_friends):
        """Test getting messages with a user"""
        # Send a message first
        requests.post(f"{BASE_URL}/api/messages",
            headers={"Authorization": f"Bearer {two_friends['user1']['token']}"},
            json={
                "recipient_id": two_friends['user2']['id'],
                "content": "Test message for get"
            }
        )
        
        # Get messages
        response = requests.get(
            f"{BASE_URL}/api/messages/{two_friends['user2']['id']}",
            headers={"Authorization": f"Bearer {two_friends['user1']['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        print(f"✓ Got {len(data)} messages")
    
    def test_get_conversations(self, two_friends):
        """Test getting conversations list"""
        # Send a message first
        requests.post(f"{BASE_URL}/api/messages",
            headers={"Authorization": f"Bearer {two_friends['user1']['token']}"},
            json={
                "recipient_id": two_friends['user2']['id'],
                "content": "Test message for conversations"
            }
        )
        
        # Get conversations
        response = requests.get(f"{BASE_URL}/api/messages/conversations",
            headers={"Authorization": f"Bearer {two_friends['user1']['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} conversations")


class TestAI:
    """AI generation tests"""
    
    @pytest.fixture
    def auth_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    def test_ai_text_generation(self, auth_token):
        """Test AI text generation"""
        response = requests.post(f"{BASE_URL}/api/ai/generate",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"prompt": "Say hello in one word", "type": "text"},
            timeout=60
        )
        assert response.status_code == 200
        data = response.json()
        assert "type" in data
        assert data["type"] == "text"
        assert "content" in data
        print(f"✓ AI text generation working: {data['content'][:50]}...")
    
    def test_ai_code_generation(self, auth_token):
        """Test AI code generation"""
        response = requests.post(f"{BASE_URL}/api/ai/generate",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"prompt": "Write a simple hello world function in Python", "type": "code"},
            timeout=60
        )
        assert response.status_code == 200
        data = response.json()
        assert "type" in data
        assert data["type"] == "code"
        assert "content" in data
        print(f"✓ AI code generation working")
    
    def test_ai_unauthenticated(self):
        """Test AI generation without auth"""
        response = requests.post(f"{BASE_URL}/api/ai/generate",
            json={"prompt": "Test", "type": "text"}
        )
        assert response.status_code == 401
        print("✓ Unauthenticated AI access correctly rejected")


class TestContact:
    """Contact form tests"""
    
    def test_send_contact_message(self):
        """Test sending a contact message"""
        response = requests.post(f"{BASE_URL}/api/contact", json={
            "name": "Test Contact",
            "email": "test@contact.com",
            "subject": "Test Subject",
            "message": "This is a test contact message"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print("✓ Contact message sent successfully")
    
    def test_contact_invalid_email(self):
        """Test contact with invalid email"""
        response = requests.post(f"{BASE_URL}/api/contact", json={
            "name": "Test Contact",
            "email": "invalid-email",
            "subject": "Test Subject",
            "message": "This is a test contact message"
        })
        assert response.status_code == 422
        print("✓ Invalid contact email correctly rejected")


class TestAdmin:
    """Admin endpoint tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return response.json()["token"]
    
    @pytest.fixture
    def regular_user_token(self):
        """Get regular user auth token"""
        email = f"regular_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Regular User",
            "email": email,
            "password": "testpass123"
        })
        return response.json()["token"]
    
    def test_admin_stats(self, admin_token):
        """Test getting admin stats"""
        response = requests.get(f"{BASE_URL}/api/admin/stats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        assert "posts" in data
        assert "messages" in data
        print(f"✓ Admin stats: {data['users']} users, {data['posts']} posts")
    
    def test_admin_messages(self, admin_token):
        """Test getting admin messages"""
        response = requests.get(f"{BASE_URL}/api/admin/messages",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} admin messages")
    
    def test_admin_stats_non_admin(self, regular_user_token):
        """Test admin stats access by non-admin"""
        response = requests.get(f"{BASE_URL}/api/admin/stats",
            headers={"Authorization": f"Bearer {regular_user_token}"}
        )
        assert response.status_code == 403
        print("✓ Non-admin access to admin stats correctly rejected")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
