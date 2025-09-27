document.addEventListener("DOMContentLoaded", async function () {
  flatpickr("#dueDate", {
    locale: "es",
    dateFormat: "d M Y",
    minDate: "today",
  });

  flatpickr("#reminderTime", {
    enableTime: true,
    noCalendar: true,
    dateFormat: "H:i",
    time_24hr: true,
  });

  const taskModal = new bootstrap.Modal(document.getElementById("taskModal"));
  const deleteModal = new bootstrap.Modal(document.getElementById("deleteModal"));

  const db = new TaskDatabase();
  await db.init();

  let tasks = [];
  await loadTasks();

  document.getElementById("newTaskBtn").addEventListener("click", () => {
    document.getElementById("taskForm").reset();
    document.getElementById("taskId").value = "";
    document.getElementById("modalTitle").textContent = "Nueva Tarea";
    taskModal.show();
  });

  document.getElementById("saveTaskBtn").addEventListener("click", saveTask);
  document.getElementById("confirmDeleteBtn").addEventListener("click", confirmDeleteTask);
  document.getElementById("filterSelect").addEventListener("change", renderTasks);
  document.getElementById("sortSelect").addEventListener("change", renderTasks);
  async function saveTask() {
    const taskForm = document.getElementById("taskForm");

    if (!taskForm.checkValidity()) {
      taskForm.classList.add("was-validated");
      return;
    }

    const taskId = document.getElementById("taskId").value;
    const title = document.getElementById("taskTitle").value.trim();
    const description = document.getElementById("taskDescription").value.trim();
    const dueDate = document.getElementById("dueDate").value;
    const reminderTime = document.getElementById("reminderTime").value;

    const dueDateObj = new Date(`${dueDate} ${reminderTime}`);
    if (dueDateObj <= new Date()) {
      document.getElementById("dueDate").classList.add("is-invalid");
      return;
    }

    const taskData = {
      title,
      description,
      dueDate,
      reminderTime
    };

    try {
      if (taskId) {
        await db.updateTask(parseInt(taskId), taskData);
      } else {
        await db.addTask(taskData);
      }

      await loadTasks();
      renderTasks();
      taskModal.hide();
      taskForm.classList.remove("was-validated");
    } catch (error) {
      console.error('Error saving task:', error);
      alert('Error al guardar la tarea. Por favor intente nuevamente.');
    }
  }

  async function editTask(e) {
    const taskId = parseInt(e.target.getAttribute("data-task-id"));
    
    try {
      const task = await db.getTaskById(taskId);
      
      if (task) {
        document.getElementById("taskId").value = task.id;
        document.getElementById("taskTitle").value = task.title;
        document.getElementById("taskDescription").value = task.description || "";
        document.getElementById("dueDate").value = task.dueDate;
        document.getElementById("reminderTime").value = task.reminderTime;

        document.getElementById("modalTitle").textContent = "Editar Tarea";
        taskModal.show();
      }
    } catch (error) {
      console.error('Error loading task for edit:', error);
    }
  }

  function deleteTask(e) {
    const taskId = e.target.getAttribute("data-task-id");
    document.getElementById("deleteTaskId").value = taskId;
    deleteModal.show();
  }

  async function confirmDeleteTask() {
    const taskId = parseInt(document.getElementById("deleteTaskId").value);
    
    try {
      await db.deleteTask(taskId);
      await loadTasks();
      renderTasks();
      deleteModal.hide();
    } catch (error) {
      console.error('Error deleting task:', error);
      alert('Error al eliminar la tarea. Por favor intente nuevamente.');
    }
  }

  async function toggleTaskStatus(e) {
    const checkbox = e.target;
    const taskId = parseInt(checkbox.id.replace("task", ""));
    
    try {
      await db.updateTask(taskId, { completed: checkbox.checked });
      await loadTasks();
      renderTasks();
    } catch (error) {
      console.error('Error updating task status:', error);
      checkbox.checked = !checkbox.checked;
    }
  }

  async function loadTasks() {
    try {
      tasks = await db.getAllTasks();
    } catch (error) {
      console.error('Error loading tasks:', error);
      tasks = [];
    }
  }

  function renderTasks() {
    const filter = document.getElementById("filterSelect").value;
    const sort = document.getElementById("sortSelect").value;

    let allTasks = [...tasks];

    allTasks.sort((a, b) => {
      const dateA = new Date(`${a.dueDate} ${a.reminderTime}`);
      const dateB = new Date(`${b.dueDate} ${b.reminderTime}`);
      return sort === "asc" ? dateA - dateB : dateB - dateA;
    });

    let pendingTasks = allTasks.filter((task) => !task.completed);
    let completedTasks = allTasks.filter((task) => task.completed);

    if (filter === "pending") {
      completedTasks = [];
    } else if (filter === "completed") {
      pendingTasks = [];
    }

    renderTaskList(pendingTasks, "pendingTasksList");
    renderTaskList(completedTasks, "completedTasksList");
  }

  function renderTaskList(taskList, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    if (taskList.length === 0) {
      container.innerHTML = '<div class="empty-list">No hay tareas para mostrar</div>';
      return;
    }

    taskList.forEach((task) => {
      const now = new Date();
      const taskDate = new Date(`${task.dueDate} ${task.reminderTime}`);
      const timeDiff = taskDate - now;
      const daysRemaining = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

      let taskStatus = "task-normal";
      if (task.completed) {
        taskStatus = "task-completed";
      } else if (timeDiff < 0) {
        taskStatus = "task-overdue";
      } else if (daysRemaining <= 2) {
        taskStatus = "task-due-soon";
      }

      const taskItem = document.createElement("div");
      taskItem.className = `task-item ${taskStatus} p-3 bg-white mt-2`;
      taskItem.innerHTML = `
        <div class="d-flex">
          <div class="form-check">
            <input class="form-check-input task-check" type="checkbox" id="task${task.id}" ${task.completed ? "checked" : ""}>
            <label class="form-check-label task-title" for="task${task.id}">
              ${task.title}
            </label>
          </div>
          <div class="task-actions">
            ${!task.completed ? `<i class="fas fa-pencil action-icon me-2" data-task-id="${task.id}"></i>` : ""}
            <i class="fas fa-trash-alt action-icon text-danger" data-task-id="${task.id}"></i>
          </div>
        </div>
        <div class="mt-2 d-flex align-items-center flex-wrap">
          <span class="task-due-date me-2">
            <i class="far fa-calendar-alt me-1"></i>${task.dueDate}
          </span>
          <span class="badge bg-primary badge-reminder">
            <i class="far fa-clock me-1"></i>${task.reminderTime}
          </span>
        </div>
        ${task.description ? `<div class="task-description">${task.description}</div>` : ""}
      `;

      container.appendChild(taskItem);
    });

    container.querySelectorAll(".task-check").forEach((checkbox) => {
      checkbox.addEventListener("change", toggleTaskStatus);
    });

    container.querySelectorAll(".fa-pencil").forEach((editIcon) => {
      editIcon.addEventListener("click", editTask);
    });

    container.querySelectorAll(".fa-trash-alt").forEach((deleteIcon) => {
      deleteIcon.addEventListener("click", deleteTask);
    });
  }

  renderTasks();
});