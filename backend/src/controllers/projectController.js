import prisma from '../prisma.js';

export const getProjects = async (req, res) => {
  const { role, id: userId } = req.user;
  const { programId } = req.query;

  try {
    let projects;

    const projectInclude = {
      program: {
        select: { id: true, title: true },
      },
      createdBy: {
        select: { id: true, name: true, email: true, role: true, avatar: true },
      },
      tasks: {
        select: { id: true, status: true, dueDate: true },
      },
    };

    const programFilter = programId && programId !== 'all' ? { programId: parseInt(programId) } : {};

    if (role === 'admin') {
      // Admins see admin and executive projects (manager-created projects remain private to managers)
      projects = await prisma.project.findMany({
        where: {
          ...programFilter,
          createdBy: { role: { in: ['admin', 'executive'] } },
        },
        include: projectInclude,
        orderBy: { id: 'desc' },
      });
    } else if (role === 'executive') {
      projects = await prisma.project.findMany({
        where: programFilter,
        include: projectInclude,
        orderBy: { id: 'desc' },
      });
    } else if (role === 'manager') {
      // Managers see projects they created or have tasks in
      projects = await prisma.project.findMany({
        where: {
          ...programFilter,
          OR: [
            { createdById: userId },
            { createdBy: { role: 'executive' } },
            {
              tasks: {
                some: {
                  OR: [
                    { assignedToId: userId },
                    { assignedById: userId }
                  ]
                }
              }
            }
          ]
        },
        include: projectInclude,
        orderBy: { id: 'desc' },
      });
    } else {
      // Employees are not allowed to view project-level lists or metrics
      return res.status(403).json({ error: 'Access forbidden: Employees do not have access to high-level project metrics.' });
    }

    // Process projects data to calculate metrics
    const now = new Date();
    const formattedProjects = projects.map((p) => {
      const totalTasks = p.tasks.length;
      const completedTasks = p.tasks.filter((t) => t.status === 'completed').length;
      
      const overdueTasks = p.tasks.filter((t) => {
        return t.status !== 'completed' && new Date(t.dueDate) < now;
      }).length;

      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        id: p.id,
        programId: p.programId,
        program: p.program,
        title: p.title,
        description: p.description,
        link: p.link,
        createdById: p.createdById,
        createdBy: p.createdBy,
        metrics: {
          totalTasks,
          completedTasks,
          overdueTasks,
          progress,
        },
      };
    });

    res.json(formattedProjects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch projects.' });
  }
};

export const createProject = async (req, res) => {
  const { programId, title, description, link } = req.body;
  const userId = req.user.id;

  if (!programId) {
    return res.status(400).json({ error: 'Program selection is required.' });
  }
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Project title is required.' });
  }

  try {
    const parentProgram = await prisma.program.findUnique({
      where: { id: parseInt(programId) },
      select: { id: true },
    });

    if (!parentProgram) {
      return res.status(404).json({ error: 'Parent program not found.' });
    }

    const project = await prisma.project.create({
      data: {
        programId: parseInt(programId),
        title: title.trim(),
        description: description?.trim() || null,
        link: link ? link.trim() : null,
        createdById: userId,
      },
      include: {
        program: { select: { id: true, title: true } },
        createdBy: {
          select: { id: true, name: true, email: true, role: true, avatar: true },
        },
      },
    });

    res.status(201).json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create project.' });
  }
};

export const updateProject = async (req, res) => {
  const { id } = req.params;
  const { title, description, link } = req.body;
  const { role, id: userId } = req.user;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Project title is required.' });
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id: parseInt(id) },
      include: { createdBy: { select: { id: true, role: true } } },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const canEdit = (role === 'admin' && project.createdBy.role === 'admin')
      || (role === 'manager' && project.createdById === userId);

    if (!canEdit) {
      return res.status(403).json({ error: 'Access forbidden: You can only edit projects you manage.' });
    }

    const updatedProject = await prisma.project.update({
      where: { id: parseInt(id) },
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        link: link?.trim() || null,
      },
      include: {
        program: { select: { id: true, title: true } },
        createdBy: { select: { id: true, name: true, email: true, role: true, avatar: true } },
      },
    });

    res.json(updatedProject);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update project.' });
  }
};

export const deleteProject = async (req, res) => {
  const { id } = req.params;
  const { role, id: userId } = req.user;

  try {
    const project = await prisma.project.findUnique({
      where: { id: parseInt(id) },
      include: {
        createdBy: { select: { id: true, role: true } },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Role check: Managers can only delete projects they created. Admins can only delete admin projects.
    if (role === 'manager' && project.createdById !== userId) {
      return res.status(403).json({ error: 'Access forbidden: You can only delete projects created by you.' });
    }
    if (role === 'admin' && project.createdBy.role !== 'admin') {
      return res.status(403).json({ error: 'Access forbidden: Admins cannot delete manager projects.' });
    }

    await prisma.project.delete({
      where: { id: parseInt(id) },
    });

    res.json({ message: 'Project deleted successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete project.' });
  }
};
