import prisma from '../prisma.js';

export const getPrograms = async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let programs;

    const programInclude = {
      createdBy: {
        select: { id: true, name: true, email: true, role: true, avatar: true },
      },
      projects: {
        include: {
          createdBy: { select: { id: true, role: true } },
          tasks: {
            select: { id: true, status: true, dueDate: true, assignedToId: true, assignedById: true },
          },
        },
        orderBy: { id: 'desc' },
      },
    };

    if (role === 'admin') {
      programs = await prisma.program.findMany({
        where: {
          createdBy: { role: { in: ['admin', 'executive'] } },
        },
        include: programInclude,
        orderBy: { id: 'desc' },
      });
    } else if (role === 'executive') {
      programs = await prisma.program.findMany({
        include: programInclude,
        orderBy: { id: 'desc' },
      });
    } else if (role === 'manager') {
      programs = await prisma.program.findMany({
        where: {
          OR: [
            { createdById: userId },
            { createdBy: { role: 'executive' } },
            {
              projects: {
                some: {
                  OR: [
                    { createdById: userId },
                    {
                      tasks: {
                        some: {
                          OR: [{ assignedToId: userId }, { assignedById: userId }],
                        },
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
        include: programInclude,
        orderBy: { id: 'desc' },
      });
    } else {
      return res.status(403).json({ error: 'Access forbidden: Employees do not have access to high-level program metrics.' });
    }

    const now = new Date();
    const formattedPrograms = programs.map((prog) => {
      const visibleProjects = prog.projects.filter((proj) => {
        if (role === 'executive') return true;
        if (role === 'admin') return proj.createdBy?.role === 'admin' || proj.createdBy?.role === 'executive';
        return (
          proj.createdById === userId ||
          proj.createdBy?.role === 'executive' ||
          proj.tasks.some((t) => t.assignedToId === userId || t.assignedById === userId)
        );
      });

      const allTasks = visibleProjects.flatMap((proj) => proj.tasks);
      const totalProjects = visibleProjects.length;
      const totalTasks = allTasks.length;
      const completedTasks = allTasks.filter((t) => t.status === 'completed').length;
      const overdueTasks = allTasks.filter((t) => t.status !== 'completed' && new Date(t.dueDate) < now).length;
      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        id: prog.id,
        title: prog.title,
        description: prog.description,
        link: prog.link,
        createdById: prog.createdById,
        createdBy: prog.createdBy,
        createdAt: prog.createdAt,
        metrics: {
          totalProjects,
          totalTasks,
          completedTasks,
          overdueTasks,
          progress,
        },
      };
    });

    res.json(formattedPrograms);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch programs.' });
  }
};

export const createProgram = async (req, res) => {
  const { title, description, link } = req.body;
  const userId = req.user.id;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Program title is required.' });
  }

  try {
    const program = await prisma.program.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        link: link ? link.trim() : null,
        createdById: userId,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true, role: true, avatar: true },
        },
      },
    });

    res.status(201).json(program);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create program.' });
  }
};

export const updateProgram = async (req, res) => {
  const { id } = req.params;
  const { title, description, link } = req.body;
  const { role, id: userId } = req.user;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Program title is required.' });
  }

  try {
    const program = await prisma.program.findUnique({
      where: { id: parseInt(id) },
      include: { createdBy: { select: { id: true, role: true } } },
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found.' });
    }

    const canEdit = (role === 'admin' && program.createdBy.role === 'admin')
      || (role === 'manager' && program.createdById === userId);

    if (!canEdit) {
      return res.status(403).json({ error: 'Access forbidden: You can only edit programs you manage.' });
    }

    const updatedProgram = await prisma.program.update({
      where: { id: parseInt(id) },
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        link: link?.trim() || null,
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true, role: true, avatar: true } },
      },
    });

    res.json(updatedProgram);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update program.' });
  }
};

export const deleteProgram = async (req, res) => {
  const { id } = req.params;
  const { role, id: userId } = req.user;

  try {
    const program = await prisma.program.findUnique({
      where: { id: parseInt(id) },
      include: {
        createdBy: { select: { id: true, role: true } },
      },
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found.' });
    }

    if (role === 'manager' && program.createdById !== userId) {
      return res.status(403).json({ error: 'Access forbidden: You can only delete programs created by you.' });
    }
    if (role === 'admin' && program.createdBy.role !== 'admin') {
      return res.status(403).json({ error: 'Access forbidden: Admins cannot delete manager programs.' });
    }

    await prisma.program.delete({
      where: { id: parseInt(id) },
    });

    res.json({ message: 'Program deleted successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete program.' });
  }
};
