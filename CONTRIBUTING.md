# Contributing to Smart Inventory Management System

Thank you for your interest in contributing to the Smart Inventory Management System! We welcome contributions from the community and are grateful for your support.

## 🤝 How to Contribute

### Reporting Issues

1. **Check existing issues** first to avoid duplicates
2. **Use issue templates** when creating new issues
3. **Provide detailed information** including:
   - Steps to reproduce
   - Expected vs actual behavior
   - Environment details (OS, browser, versions)
   - Screenshots if applicable

### Suggesting Features

1. **Open a feature request** using the feature request template
2. **Describe the problem** your feature would solve
3. **Explain your proposed solution** in detail
4. **Consider alternatives** and mention them

### Code Contributions

#### Getting Started

1. **Fork the repository**
2. **Clone your fork**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/Inventory-Management-System.git
   cd Inventory-Management-System
   ```
3. **Create a feature branch**:
   ```bash
   git checkout -b feature/your-feature-name
   ```

#### Development Setup

1. **Backend Setup**:
   ```bash
   cd backend
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env with your configuration
   ```

2. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   ```

3. **Database Setup**:
   ```bash
   # Start MongoDB
   mongod
   
   # Initialize database
   mongo < backend/data/init-mongo.js
   ```

#### Making Changes

1. **Follow coding standards**:
   - Python: PEP 8 style guide
   - JavaScript: ESLint configuration
   - Use meaningful variable and function names
   - Add comments for complex logic

2. **Write tests**:
   - Add unit tests for new functions
   - Add integration tests for API endpoints
   - Ensure all tests pass before submitting

3. **Update documentation**:
   - Update README if needed
   - Add docstrings to new functions
   - Update API documentation

#### Testing

```bash
# Backend tests
cd backend
python -m pytest tests/ -v

# Frontend tests
cd frontend
npm test

# Run linting
npm run lint
```

#### Submitting Changes

1. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: add new feature description"
   ```

2. **Use conventional commit messages**:
   - `feat:` for new features
   - `fix:` for bug fixes
   - `docs:` for documentation changes
   - `style:` for formatting changes
   - `refactor:` for code refactoring
   - `test:` for adding tests
   - `chore:` for maintenance tasks

3. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```

4. **Create a Pull Request**:
   - Use the PR template
   - Provide a clear description
   - Link related issues
   - Request review from maintainers

## 📋 Development Guidelines

### Code Style

#### Python (Backend)
- Follow PEP 8 style guide
- Use type hints where appropriate
- Maximum line length: 88 characters
- Use meaningful variable names
- Add docstrings to all functions and classes

```python
def calculate_demand_forecast(
    sales_data: List[Dict], 
    forecast_days: int = 30
) -> Dict[str, Any]:
    """
    Calculate demand forecast using ML models.
    
    Args:
        sales_data: Historical sales data
        forecast_days: Number of days to forecast
        
    Returns:
        Dictionary containing forecast results
    """
    # Implementation here
    pass
```

#### JavaScript/React (Frontend)
- Use ESLint and Prettier configurations
- Use functional components with hooks
- Follow React best practices
- Use TypeScript-style prop validation

```javascript
const InventoryTable = ({ 
  data, 
  loading, 
  onSort, 
  onFilter 
}) => {
  // Component implementation
}

InventoryTable.propTypes = {
  data: PropTypes.array.isRequired,
  loading: PropTypes.bool,
  onSort: PropTypes.func,
  onFilter: PropTypes.func
}
```

### Database Guidelines

- Use proper indexing for queries
- Follow MongoDB best practices
- Use meaningful collection and field names
- Add validation schemas where appropriate

### API Guidelines

- Follow RESTful conventions
- Use proper HTTP status codes
- Include comprehensive error handling
- Add input validation
- Document all endpoints

```python
@app.route('/api/products', methods=['GET'])
@jwt_required()
@require_permission('view_products')
def get_products():
    """
    Get products with filtering and pagination.
    
    Query Parameters:
        page (int): Page number (default: 1)
        limit (int): Items per page (default: 20)
        category (str): Filter by category
        search (str): Search term
        
    Returns:
        JSON response with products and pagination info
    """
    # Implementation here
```

### UI/UX Guidelines

- Follow mobile-first responsive design
- Use consistent spacing and typography
- Implement proper loading states
- Add error handling and user feedback
- Ensure accessibility compliance

## 🧪 Testing Guidelines

### Backend Testing
- Write unit tests for all business logic
- Add integration tests for API endpoints
- Test error conditions and edge cases
- Maintain test coverage above 80%

### Frontend Testing
- Test component rendering
- Test user interactions
- Test API integration
- Add accessibility tests

### Test Structure
```
tests/
├── backend/
│   ├── unit/
│   │   ├── test_models.py
│   │   └── test_utils.py
│   ├── integration/
│   │   └── test_api.py
│   └── fixtures/
│       └── sample_data.py
└── frontend/
    ├── components/
    │   └── Button.test.js
    └── pages/
        └── Dashboard.test.js
```

## 📚 Documentation

### Code Documentation
- Add docstrings to all Python functions
- Use JSDoc for JavaScript functions
- Include examples in documentation
- Keep documentation up to date

### User Documentation
- Update user guides for new features
- Add screenshots for UI changes
- Include troubleshooting information
- Provide clear installation instructions

## 🚀 Release Process

### Version Numbers
We use [Semantic Versioning](https://semver.org/):
- `MAJOR.MINOR.PATCH`
- Major: Breaking changes
- Minor: New features (backward compatible)
- Patch: Bug fixes

### Release Checklist
- [ ] All tests pass
- [ ] Documentation updated
- [ ] Version number bumped
- [ ] Changelog updated
- [ ] Release notes prepared

## 🏆 Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- GitHub contributors page
- Special mentions for significant contributions

## 📞 Getting Help

- **GitHub Discussions**: For questions and general discussion
- **GitHub Issues**: For bug reports and feature requests
- **Email**: [Your email] for private matters

## 📜 Code of Conduct

### Our Pledge
We pledge to make participation in our project a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity and expression, level of experience, nationality, personal appearance, race, religion, or sexual identity and orientation.

### Our Standards
- Use welcoming and inclusive language
- Be respectful of differing viewpoints
- Accept constructive criticism gracefully
- Focus on what is best for the community
- Show empathy towards other community members

### Enforcement
Instances of abusive, harassing, or otherwise unacceptable behavior may be reported by contacting the project team. All complaints will be reviewed and investigated promptly and fairly.

Thank you for contributing to the Smart Inventory Management System! 🎉
