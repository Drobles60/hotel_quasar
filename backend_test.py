import requests
import sys
import json
from datetime import datetime, timedelta

class HotelAPITester:
    def __init__(self, base_url="https://hotel-management-17.preview.emergentagent.com"):
        self.base_url = base_url
        self.admin_token = None
        self.reception_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, description=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   Description: {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict):
                        print(f"   Response keys: {list(response_data.keys())}")
                    elif isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                except:
                    print(f"   Response: Non-JSON response")
                return success, response.json() if response.content else {}
            else:
                self.failed_tests.append({
                    "test": name,
                    "endpoint": endpoint,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout")
            self.failed_tests.append({"test": name, "endpoint": endpoint, "error": "Timeout"})
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({"test": name, "endpoint": endpoint, "error": str(e)})
            return False, {}

    def test_auth_admin(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST", 
            "api/auth/login",
            200,
            data={"email": "admin@casaalma.com", "password": "admin123"},
            description="Login with admin credentials"
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token acquired: {self.admin_token[:20]}...")
            return True
        return False

    def test_auth_reception(self):
        """Test reception login"""
        success, response = self.run_test(
            "Reception Login",
            "POST",
            "api/auth/login", 
            200,
            data={"email": "recepcion@casaalma.com", "password": "recepcion123"},
            description="Login with reception credentials"
        )
        if success and 'token' in response:
            self.reception_token = response['token']
            print(f"   Reception token acquired: {self.reception_token[:20]}...")
            return True
        return False

    def test_public_catalog(self):
        """Test public catalog endpoints"""
        print(f"\n🏨 Testing Public Catalog APIs...")
        
        # Test basic catalog
        self.run_test(
            "Get Catalog",
            "GET",
            "api/catalog",
            200,
            description="Public catalog without authentication"
        )

        # Test price calculation
        self.run_test(
            "Calculate Price",
            "GET", 
            "api/catalog/calculate-price?room_type_id=rt-suite&check_in=2026-03-01&check_out=2026-03-05",
            200,
            description="Price calculation for suite room type"
        )

    def test_authenticated_endpoints(self):
        """Test authenticated admin endpoints"""
        if not self.admin_token:
            print("❌ Skipping authenticated tests - no admin token")
            return

        print(f"\n🔐 Testing Authenticated APIs...")
        
        # Room types
        self.run_test(
            "Get Room Types",
            "GET",
            "api/room-types",
            200,
            token=self.admin_token,
            description="List all room types"
        )

        # Rooms
        success, rooms_response = self.run_test(
            "Get Rooms",
            "GET", 
            "api/rooms",
            200,
            token=self.admin_token,
            description="List all rooms"
        )

        # Test room detail if rooms exist
        if success and rooms_response.get('items'):
            room_id = rooms_response['items'][0]['id']
            self.run_test(
                "Get Room Detail",
                "GET",
                f"api/rooms/{room_id}",
                200,
                token=self.admin_token,
                description=f"Get details for room {room_id}"
            )

        # Amenities
        self.run_test(
            "Get Amenities",
            "GET",
            "api/amenities",
            200,
            token=self.admin_token,
            description="List all amenities"
        )

        # Rates
        self.run_test(
            "Get Rates",
            "GET",
            "api/rates",
            200,
            token=self.admin_token,
            description="List all rates"
        )

        # Seasons
        self.run_test(
            "Get Seasons",
            "GET",
            "api/seasons",
            200,
            token=self.admin_token,
            description="List all seasons"
        )

        # Date overrides
        self.run_test(
            "Get Date Overrides",
            "GET",
            "api/date-overrides",
            200,
            token=self.admin_token,
            description="List date overrides"
        )

        # Dashboard stats
        self.run_test(
            "Get Dashboard Stats",
            "GET",
            "api/dashboard/stats",
            200,
            token=self.admin_token,
            description="Dashboard statistics"
        )

        # Settings
        self.run_test(
            "Get Settings", 
            "GET",
            "api/settings",
            200,
            token=self.admin_token,
            description="Hotel settings"
        )

    def test_reservations_workflow(self):
        """Test reservation creation and management"""
        if not self.admin_token:
            print("❌ Skipping reservation tests - no admin token")
            return

        print(f"\n📅 Testing Reservations Workflow...")

        # List existing reservations
        success, reservations_response = self.run_test(
            "List Reservations",
            "GET",
            "api/reservations",
            200,
            token=self.admin_token,
            description="List all reservations"
        )

        # Create a new reservation
        tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
        day_after = (datetime.now() + timedelta(days=3)).strftime('%Y-%m-%d')
        
        reservation_data = {
            "room_type_id": "rt-suite",
            "guest_name": "Test Guest",
            "guest_email": "test@example.com", 
            "guest_phone": "+57 300 123 4567",
            "guest_document_type": "CC",
            "guest_document_number": "12345678",
            "check_in": tomorrow,
            "check_out": day_after,
            "total_price": 350000
        }

        success, reservation = self.run_test(
            "Create Reservation",
            "POST",
            "api/reservations",
            201,
            data=reservation_data,
            token=self.admin_token,
            description="Create a new reservation"
        )

        if success and reservation.get('id'):
            reservation_id = reservation['id']
            
            # Test status update
            self.run_test(
                "Update Reservation Status",
                "PUT",
                f"api/reservations/{reservation_id}/status",
                200,
                data={"status": "confirmada"},
                token=self.admin_token,
                description="Change reservation to confirmed"
            )

    def test_service_charges(self):
        """Test service charges CRUD operations"""
        if not self.admin_token:
            print("❌ Skipping service charges tests - no admin token")
            return

        print(f"\n🛎️ Testing Service Charges APIs...")

        # Get a reservation for testing
        success, reservations = self.run_test(
            "Get Reservations for Service Charges",
            "GET", 
            "api/reservations?limit=1",
            200,
            token=self.admin_token,
            description="Get a reservation for service charges testing"
        )

        if not (success and reservations.get('items')):
            print("❌ No reservations found for service charges testing")
            return

        reservation_id = reservations['items'][0]['id']
        print(f"   Using reservation ID: {reservation_id}")

        # Test creating service charges
        charge_data = {
            "reservation_id": reservation_id,
            "description": "Botella de agua minibar",
            "category": "minibar", 
            "quantity": 2,
            "unit_price": 8000
        }

        success, charge = self.run_test(
            "Create Service Charge",
            "POST",
            "api/service-charges",
            201,
            data=charge_data,
            token=self.admin_token,
            description="Create a service charge"
        )

        charge_id = None
        if success and charge.get('id'):
            charge_id = charge['id']
            print(f"   Created charge ID: {charge_id}")

        # Test listing service charges
        success, charges_list = self.run_test(
            "List Service Charges", 
            "GET",
            f"api/service-charges/{reservation_id}",
            200,
            token=self.admin_token,
            description=f"List service charges for reservation {reservation_id}"
        )

        if success and charges_list:
            print(f"   Found {len(charges_list)} service charges")

        # Test deleting service charge
        if charge_id:
            self.run_test(
                "Delete Service Charge",
                "DELETE",
                f"api/service-charges/{charge_id}",
                200,
                token=self.admin_token,
                description=f"Delete service charge {charge_id}"
            )

    def test_invoicing(self):
        """Test invoicing workflow"""
        if not self.admin_token:
            print("❌ Skipping invoice tests - no admin token")
            return

        print(f"\n💰 Testing Enhanced Invoicing...")

        # Get reservations to test invoicing
        success, reservations = self.run_test(
            "Get Reservations for Invoice",
            "GET", 
            "api/reservations?limit=1",
            200,
            token=self.admin_token,
            description="Get a reservation for invoice testing"
        )

        if success and reservations.get('items'):
            reservation_id = reservations['items'][0]['id']
            print(f"   Using reservation ID: {reservation_id}")
            
            # Create a service charge first
            charge_data = {
                "reservation_id": reservation_id,
                "description": "Restaurante - Cena buffet",
                "category": "restaurante", 
                "quantity": 1,
                "unit_price": 75000
            }

            charge_success, charge = self.run_test(
                "Create Service Charge for Invoice",
                "POST",
                "api/service-charges", 
                201,
                data=charge_data,
                token=self.admin_token,
                description="Add service charge before invoice generation"
            )

            # Get/Create invoice with line items
            success, invoice = self.run_test(
                "Get Invoice with Line Items",
                "GET",
                f"api/invoices/{reservation_id}",
                200,
                token=self.admin_token,
                description=f"Get enhanced invoice for reservation {reservation_id}"
            )

            if success and invoice.get('id'):
                # Verify invoice has line_items
                if 'line_items' in invoice:
                    print(f"   ✓ Invoice includes line_items: {len(invoice['line_items'])} items")
                    room_items = [item for item in invoice['line_items'] if item.get('type') == 'room']
                    service_items = [item for item in invoice['line_items'] if item.get('type') == 'service']
                    print(f"   ✓ Room charges: {len(room_items)}, Service charges: {len(service_items)}")
                else:
                    print(f"   ❌ Invoice missing line_items field")

                # Test PDF export
                try:
                    import requests
                    pdf_url = f"{self.base_url}/api/invoices/{reservation_id}/pdf"
                    headers = {'Authorization': f'Bearer {self.admin_token}'}
                    pdf_response = requests.get(pdf_url, headers=headers, timeout=15)
                    
                    if pdf_response.status_code == 200 and pdf_response.headers.get('content-type') == 'application/pdf':
                        self.tests_run += 1
                        self.tests_passed += 1
                        print(f"\n🔍 Testing PDF Export...")
                        print(f"✅ Passed - PDF exported successfully (Size: {len(pdf_response.content)} bytes)")
                    else:
                        self.tests_run += 1
                        print(f"\n🔍 Testing PDF Export...")
                        print(f"❌ Failed - Expected PDF, got {pdf_response.status_code} with content-type: {pdf_response.headers.get('content-type')}")
                        self.failed_tests.append({
                            "test": "PDF Export",
                            "endpoint": f"api/invoices/{reservation_id}/pdf",
                            "expected": "200 with PDF content",
                            "actual": f"{pdf_response.status_code} with {pdf_response.headers.get('content-type')}"
                        })
                except Exception as e:
                    self.tests_run += 1
                    print(f"\n🔍 Testing PDF Export...")
                    print(f"❌ Failed - Error: {str(e)}")
                    self.failed_tests.append({"test": "PDF Export", "endpoint": f"api/invoices/{reservation_id}/pdf", "error": str(e)})

                # Test payment registration
                payment_data = {
                    "invoice_id": invoice['id'],
                    "amount": 50000,
                    "method": "efectivo",
                    "notes": "Test payment"
                }
                
                self.run_test(
                    "Register Payment",
                    "POST",
                    "api/invoices/payments",
                    201,
                    data=payment_data,
                    token=self.admin_token,
                    description="Register a payment"
                )

                # Test invoice discount
                discount_data = {
                    "reservation_id": reservation_id,
                    "subtotal": invoice.get('subtotal', 0),
                    "tax_rate": invoice.get('tax_rate', 19),
                    "discount": 25000
                }

                self.run_test(
                    "Apply Invoice Discount",
                    "PUT", 
                    f"api/invoices/{invoice['id']}",
                    200,
                    data=discount_data,
                    token=self.admin_token,
                    description="Apply discount to invoice"
                )

    def print_summary(self):
        """Print test results summary"""
        print(f"\n" + "="*60)
        print(f"🏨 Casa Alma Hotel API Test Summary")
        print(f"="*60)
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"✅ Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests ({len(self.failed_tests)}):")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"  {i}. {test['test']} - {test['endpoint']}")
                if 'expected' in test:
                    print(f"     Expected: {test['expected']}, Got: {test['actual']}")
                if 'error' in test:
                    print(f"     Error: {test['error']}")
                if 'response' in test:
                    print(f"     Response: {test['response']}")
        else:
            print(f"\n🎉 All tests passed!")

        return self.tests_passed == self.tests_run

def main():
    """Run all API tests"""
    print(f"🚀 Starting Casa Alma Hotel API Tests...")
    print(f"Backend URL: https://hotel-management-17.preview.emergentagent.com")
    
    tester = HotelAPITester()

    # Test authentication first
    auth_success = False
    if tester.test_auth_admin():
        auth_success = True
    
    if tester.test_auth_reception():
        auth_success = True
        
    if not auth_success:
        print(f"\n❌ Authentication failed completely - cannot proceed with protected endpoints")
        tester.print_summary()
        return 1

    # Test public endpoints
    tester.test_public_catalog()
    
    # Test authenticated endpoints  
    tester.test_authenticated_endpoints()
    
    # Test workflows
    tester.test_service_charges()
    tester.test_reservations_workflow()
    tester.test_invoicing()

    # Print final summary
    success = tester.print_summary()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())