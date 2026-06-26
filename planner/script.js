document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const taskInput = document.getElementById('task-input');
    const taskDate = document.getElementById('task-date');
    const taskPriority = document.getElementById('task-priority');
    const taskCategory = document.getElementById('task-category');
    const addBtn = document.getElementById('add-btn');
    const taskContainer = document.getElementById('task-container');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const digitalClock = document.getElementById('digital-clock');
    const searchInput = document.getElementById('search-input');
    
    // Clock Hands
    const hourHand = document.getElementById('hour-hand');
    const minuteHand = document.getElementById('minute-hand');
    const secondHand = document.getElementById('second-hand');

    // State
    let tasks = JSON.parse(localStorage.getItem('planner-tasks')) || [];
    let currentFilter = 'all';
    let searchQuery = '';
    let isDarkMode = localStorage.getItem('planner-theme') === 'dark';

    // Initialize Theme
    if (isDarkMode) {
        document.body.classList.replace('light-mode', 'dark-mode');
        updateThemeIcons();
    }

    // Start Clock
    updateClock();
    setInterval(updateClock, 1000);

    // Initial Render
    renderTasks();

    // Event Listeners
    addBtn.addEventListener('click', addTask);
    themeToggle.addEventListener('click', toggleTheme);
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderTasks();
        });
    });

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderTasks();
    });

    // Drag and Drop Logic
    taskContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        const draggingItem = document.querySelector('.dragging');
        const siblings = [...taskContainer.querySelectorAll('.task-card:not(.dragging)')];
        
        const nextSibling = siblings.find(sibling => {
            const box = sibling.getBoundingClientRect();
            // In a grid, we use both X and Y or just check center point
            return e.clientY <= box.top + box.height / 2;
        });
        
        if (nextSibling) {
            taskContainer.insertBefore(draggingItem, nextSibling);
        } else {
            taskContainer.appendChild(draggingItem);
        }
    });

    taskContainer.addEventListener('dragend', () => {
        // Update task order based on DOM
        const newOrderIds = [...taskContainer.querySelectorAll('.task-card')].map(card => 
            parseInt(card.getAttribute('data-id'))
        );
        
        const reorderedTasks = newOrderIds.map(id => tasks.find(t => t.id === id));
        // Note: This only works if we're viewing 'All' tasks. 
        // If filtered, we need more complex logic to update only those.
        // For simplicity, we'll update the main list if filter is 'all'.
        if (currentFilter === 'all' && searchQuery === '') {
            tasks = reorderedTasks;
            saveTasks();
        }
    });

    function updateClock() {
        const now = new Date();
        digitalClock.textContent = now.toLocaleTimeString();

        const seconds = now.getSeconds();
        const minutes = now.getMinutes();
        const hours = now.getHours();

        const secDeg = (seconds / 60) * 360;
        const minDeg = (minutes / 60) * 360 + (seconds / 60) * 6;
        const hourDeg = (hours % 12 / 12) * 360 + (minutes / 60) * 30;

        secondHand.style.transform = `translateX(-50%) rotate(${secDeg}deg)`;
        minuteHand.style.transform = `translateX(-50%) rotate(${minDeg}deg)`;
        hourHand.style.transform = `translateX(-50%) rotate(${hourDeg}deg)`;
    }

    function toggleTheme() {
        isDarkMode = !isDarkMode;
        document.body.classList.toggle('dark-mode');
        document.body.classList.toggle('light-mode');
        localStorage.setItem('planner-theme', isDarkMode ? 'dark' : 'light');
        updateThemeIcons();
    }

    function updateThemeIcons() {
        const sun = themeToggle.querySelector('.sun-icon');
        const moon = themeToggle.querySelector('.moon-icon');
        if (isDarkMode) {
            sun.style.display = 'none';
            moon.style.display = 'block';
        } else {
            sun.style.display = 'block';
            moon.style.display = 'none';
        }
    }

    function addTask() {
        const title = taskInput.value.trim();
        if (!title) return;

        const newTask = {
            id: Date.now(),
            title,
            date: taskDate.value || 'No date set',
            priority: taskPriority.value,
            category: taskCategory.value,
            completed: false
        };

        tasks.unshift(newTask); // New tasks at top
        saveTasks();
        renderTasks();
        resetInput();
    }

    function resetInput() {
        taskInput.value = '';
        taskDate.value = '';
        taskPriority.value = 'medium';
        taskCategory.value = 'work';
    }

    function deleteTask(id) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
    }

    function toggleTask(id) {
        tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
        saveTasks();
        renderTasks();
    }

    function editTask(id) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        taskInput.value = task.title;
        taskDate.value = task.date !== 'No date set' ? task.date : '';
        taskPriority.value = task.priority;
        taskCategory.value = task.category;

        deleteTask(id);
        taskInput.focus();
    }

    function saveTasks() {
        localStorage.setItem('planner-tasks', JSON.stringify(tasks));
    }

    function updateProgress() {
        if (tasks.length === 0) {
            progressFill.style.width = '0%';
            progressText.textContent = '0%';
            return;
        }
        const completedCount = tasks.filter(t => t.completed).length;
        const percentage = Math.round((completedCount / tasks.length) * 100);
        progressFill.style.width = `${percentage}%`;
        progressText.textContent = `${percentage}%`;
    }

    function renderTasks() {
        taskContainer.innerHTML = '';
        
        let filteredTasks = tasks.filter(t => {
            const matchesFilter = (currentFilter === 'all') || 
                                 (currentFilter === 'pending' && !t.completed) || 
                                 (currentFilter === 'completed' && t.completed);
            const matchesSearch = t.title.toLowerCase().includes(searchQuery);
            return matchesFilter && matchesSearch;
        });

        filteredTasks.forEach(task => {
            const card = document.createElement('div');
            card.className = `task-card ${task.completed ? 'completed' : ''}`;
            card.setAttribute('draggable', 'true');
            card.setAttribute('data-id', task.id);
            
            const dateObj = task.date !== 'No date set' ? new Date(task.date) : null;
            const dateStr = dateObj ? dateObj.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'No date set';

            card.innerHTML = `
                <div class="card-header">
                    <span class="task-title">${task.title}</span>
                    <div class="badges">
                        <span class="badge badge-priority-${task.priority}">${task.priority}</span>
                        <span class="badge badge-category">${task.category}</span>
                    </div>
                </div>
                <div class="task-meta">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    <span>${dateStr}</span>
                </div>
                <div class="card-actions">
                    <button class="card-btn complete-btn" onclick="window.toggleTask(${task.id})">
                        ${task.completed ? 'Undo' : 'Complete'}
                    </button>
                    <button class="card-btn edit-btn" onclick="window.editTask(${task.id})">Edit</button>
                    <button class="card-btn delete-btn" onclick="window.deleteTask(${task.id})">Delete</button>
                </div>
            `;

            card.addEventListener('dragstart', () => {
                setTimeout(() => card.classList.add('dragging'), 0);
            });
            card.addEventListener('dragend', () => card.classList.remove('dragging'));

            taskContainer.appendChild(card);
        });

        updateProgress();
    }

    // Expose functions to window
    window.toggleTask = toggleTask;
    window.deleteTask = deleteTask;
    window.editTask = editTask;
});
