import os
import sys
import pymysql
from dotenv import load_dotenv

# Add parent directory to sys.path to import services
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.mysql_manager import MySQLManager

load_dotenv()

def setup_demo_db():
    host = os.getenv('DB_HOST', 'localhost')
    port = int(os.getenv('DB_PORT', 3306))
    user = os.getenv('DB_USER', 'user')
    password = os.getenv('DB_PASSWORD', '1234')
    demo_db_name = 'home_finance_demo'

    print(f"Connecting to {host}:{port} as {user}...")
    
    try:
        # 1. Connect without database to create it
        conn = pymysql.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            charset='utf8mb4'
        )
        
        with conn.cursor() as cursor:
            print(f"Creating database '{demo_db_name}' if not exists...")
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS {demo_db_name}")
            conn.commit()
        conn.close()
        
        # 2. Initialize schema using MySQLManager
        print(f"Initializing schema for '{demo_db_name}'...")
        db_manager = MySQLManager(database=demo_db_name)
        db_manager.initialize_db()
        
        print("\n✅ Demo database setup complete!")
        print(f"To use the demo database, update '.env': DB_NAME={demo_db_name}")
        
    except Exception as e:
        print(f"❌ Error setting up demo database: {e}")
        sys.exit(1)

if __name__ == "__main__":
    setup_demo_db()
